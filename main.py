from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import datetime
from groq import Groq
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()

# Configure Groq API
API_KEY = os.getenv("GROQ_API_KEY")
client = None
if API_KEY:
    try:
        client = Groq(api_key=API_KEY)
    except Exception as e:
        print(f"Error initializing Groq: {e}")
else:
    print("WARNING: GROQ_API_KEY not found. AI features will be disabled.")

class Command(BaseModel):
    text: str

@app.post("/api/process")
async def process_command(command: Command):
    text = command.text.lower()
    response_text = ""
    
    import subprocess

    # System Control Commands
    if "open" in text:
        app_name = text.replace("open", "").strip()
        response_text = f"Opening {app_name} for you, sir."
        
        try:
            # Common App Mapping
            if "calculator" in app_name:
                subprocess.Popen("calc")
            elif "notepad" in app_name:
                subprocess.Popen("notepad")
            elif "paint" in app_name:
                subprocess.Popen("mspaint")
            elif "browser" in app_name or "chrome" in app_name:
                subprocess.Popen(["start", "chrome"], shell=True)
            elif "youtube" in app_name:
                subprocess.Popen(["start", "https://www.youtube.com"], shell=True)
            elif "google" in app_name:
                subprocess.Popen(["start", "https://www.google.com"], shell=True)
            elif "linkedin" in app_name:
                subprocess.Popen(["start", "https://www.linkedin.com"], shell=True)
            elif "vs code" in app_name or "code" in app_name:
                subprocess.Popen(["cmd", "/c", "code"], shell=True)
            elif "github" in app_name:
                subprocess.Popen(["start", "https://github.com"], shell=True)
            else:
                # Generic attempt to open (acts like Windows Run)
                subprocess.Popen(["start", app_name], shell=True)
                
        except Exception as e:
            response_text = f"I attempted to open {app_name}, but protocols failed: {str(e)}"

    # Static Responses (Legacy/Character)
    elif "hello" in text:
        response_text = "Greetings, sir. All systems are online."
    elif "time" in text:
        now = datetime.datetime.now().strftime("%H:%M")
        response_text = f"The current time is {now}."
    elif "who are you" in text:
        response_text = "I am Jarvis, your personal digital assistant."
    else:
        # Fallback to AI if configured
        if client:
            try:
                # System prompt to maintain character
                completion = client.chat.completions.create(
                    messages=[
                        {
                            "role": "system",
                            "content": "You are J.A.R.V.I.S., a helpful and intelligent AI assistant similar to the one in Iron Man. Keep responses concise, helpful, and in character. Do not be verbose."
                        },
                        {
                            "role": "user",
                            "content": text
                        }
                    ],
                    model="llama-3.1-8b-instant",
                )
                response_text = completion.choices[0].message.content
            except Exception as e:
                response_text = f"I encountered an error accessing my neural net: {str(e)}"
        else:
            response_text = "I'm not sure how to help with that yet, sir. (AI Module Offline - Check API Key)"

    return {"response": response_text}

app.mount("/", StaticFiles(directory="static", html=True), name="static")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
