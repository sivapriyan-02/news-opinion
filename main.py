from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

from analyzer import AnalyzerError, analyze_news

app = FastAPI()


class NewsRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    text: str = Field(min_length=1, max_length=5000)
    mode: Literal["quick", "balanced", "debate"] = "balanced"


@app.post("/analyze")
def analyze(request: NewsRequest):
    try:
        return analyze_news(request.text, request.mode)
    except AnalyzerError as error:
        raise HTTPException(status_code=503, detail=str(error))


app.mount("/", StaticFiles(directory="static", html=True), name="static")
