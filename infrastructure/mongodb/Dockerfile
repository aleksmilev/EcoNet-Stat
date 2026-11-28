FROM mongo:9.0.8

COPY mongodb-keyfile /etc/mongodb-keyfile
RUN chown mongodb:mongodb /etc/mongodb-keyfile && chmod 400 /etc/mongodb-keyfile