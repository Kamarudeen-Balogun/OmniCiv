FROM python:3.12-slim  # 3.12 required by blue-prints 0.5.1 (struct.frame_2d)

WORKDIR /app

# System deps for scientific stack / matplotlib
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential libffi-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Headless plotting
ENV MPLBACKEND=Agg

EXPOSE 8000
CMD ["uvicorn", "omniciv_compute.main:app", "--host", "0.0.0.0", "--port", "8000"]
