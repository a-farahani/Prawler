#!/bin/bash
if [ -z $1 ]; then
    echo "No arguments provided. Please specify 'dev' or 'prod'."
    exit 1
fi

if [ -z $2 ]; then
    echo "No action provided. Please specify 'up' or 'down'."
    exit 1
fi

if [ $2 == "up" ]; then
    if [ $1 == "dev" ]; then
        docker compose -f docker-compose-dev.yml up --build -d
    elif [ $1 == "prod" ]; then
        docker build -t prawler-api ./api
        docker build -t prawler-importer ./importer
        docker compose up -d
    fi
elif [ $2 == "down" ]; then
    if [ $1 == "dev" ]; then
        docker compose -f docker-compose-dev.yml down
    elif [ $1 == "prod" ]; then
        docker compose down
    fi
fi
