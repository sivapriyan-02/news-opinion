from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

from classifier import classify
from sentiment import get_sentiment
from opposition import get_opposing_view

app = FastAPI()


class NewsRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    text: str = Field(min_length=1, max_length=5000)


@app.post("/analyze")
def analyze(request: NewsRequest):
    category = classify(request.text)

    if category == "Unsupported":
        sentiment = "Not analyzed"
        opinion = "Only politics and sports news is supported."
    else:
        sentiment = get_sentiment(request.text)
        opinion = get_opposing_view(request.text, category)

    return {
        "category": category,
        "sentiment": sentiment,
        "opinion": opinion,
    }


app.mount("/", StaticFiles(directory="static", html=True), name="static")