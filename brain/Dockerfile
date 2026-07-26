FROM gcc:latest
RUN apt-get update && apt-get install -y libcurl4-openssl-dev
WORKDIR /app
COPY sender.cpp .
RUN g++ sender.cpp -lcurl -o sender
CMD ["./sender"]