# syntax=docker/dockerfile:1

FROM alpine:3.20

# You can change Pocketbase version here
ARG POCKETBASE_VERSION=0.25.4

# Set the working directory
WORKDIR /app

# Install the dependencies
RUN apk add --no-cache \
    ca-certificates \
    unzip \
    wget \
    zip \
    zlib-dev \
    bash

# Download Pocketbase
ADD https://github.com/pocketbase/pocketbase/releases/download/v${POCKETBASE_VERSION}/pocketbase_${POCKETBASE_VERSION}_linux_amd64.zip /tmp/pocketbase.zip
RUN unzip /tmp/pocketbase.zip -d /app
RUN chmod +x /app/pocketbase

# Copy hooks
COPY ./pb_hooks /app/pb_hooks
COPY ./pb_migrations /app/pb_migrations

# Start Pocketbase
CMD [ "/app/pocketbase", "serve", "--http=0.0.0.0:8090" ]