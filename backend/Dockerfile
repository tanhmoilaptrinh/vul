FROM python:3.11-slim

# Install ImageMagick (used by document_service for convert command) and other system deps
RUN apt-get update && apt-get install -y --no-install-recommends \
    imagemagick \
    libpq-dev \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Allow ImageMagick to process all file types (removes policy restrictions)
RUN sed -i 's/rights="none" pattern="PDF"/rights="read|write" pattern="PDF"/' /etc/ImageMagick-6/policy.xml || true

WORKDIR /app

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Create required directories
RUN mkdir -p uploads/trademarks documents

EXPOSE 8000

COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

CMD ["/entrypoint.sh"]
