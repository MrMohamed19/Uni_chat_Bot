import os
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from groq import Groq, APIError

# Load environment variables
load_dotenv()

app = FastAPI()

# Configure CORS to allow frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For production, replace "*" with specific domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request schema
class ChatRequest(BaseModel):
    message: str

# Groq Configuration
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
MODEL_NAME = "llama-3.3-70b-versatile"

# Initialize Groq client
client = Groq(api_key=GROQ_API_KEY)

# Load system prompt from file
def load_system_prompt():
    try:
        prompt_path = os.path.join(os.path.dirname(__file__), "system_prompt.txt")
        with open(prompt_path, "r", encoding="utf-8") as f:
            return f.read().strip()
    except FileNotFoundError:
        return "You are a helpful and concise AI assistant."

SYSTEM_PROMPT = load_system_prompt()

# Serve frontend static files (front is sibling of back)
front_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "front"))
if os.path.isdir(front_dir):
    app.mount("/static", StaticFiles(directory=front_dir), name="static")

@app.get("/")
async def serve_index():
    index_path = os.path.join(front_dir, "index.html")
    if os.path.isfile(index_path):
        return FileResponse(index_path)
    raise HTTPException(status_code=404, detail="Index file not found")

@app.post("/chat")
async def chat_endpoint(request: ChatRequest):
    if not GROQ_API_KEY:
        raise HTTPException(status_code=500, detail="Groq API Key not configured.")

    # Fallback models to try if the primary model fails
    models_to_try = [
        MODEL_NAME,
        "llama-3.1-8b-instant",
        "gemma2-9b-it",
        "mixtral-8x7b-32768",
    ]

    last_error = None
    for model in models_to_try:
        try:
            print(f"Trying model: {model}")
            chat_completion = client.chat.completions.create(
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": request.message}
                ],
                model=model,
                temperature=0.7,
                max_tokens=2048,
            )

            ai_message = chat_completion.choices[0].message.content
            print(f"Success with model: {model}")
            return {"reply": ai_message}

        except APIError as e:
            last_error = str(e)
            print(f"Model {model} failed: {last_error}")
            continue
        except Exception as e:
            last_error = str(e)
            print(f"Model {model} error: {last_error}")
            continue

    # All models failed
    print(f"All models failed. Last error: {last_error}")
    raise HTTPException(status_code=503, detail="All AI models are currently unavailable. Please try again later.")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
