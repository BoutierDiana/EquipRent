# Imagen para desplegar el backend en la nube (Render).
# Etapa 1: compila el .jar con Maven (sin tests: se corren en local/CI).
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY .mvn/render-settings.xml /app/maven-settings.xml
COPY pom.xml .
RUN mvn -s /app/maven-settings.xml -q -B dependency:go-offline
COPY src ./src
RUN mvn -s /app/maven-settings.xml -q -B package -DskipTests

# Etapa 2: solo el JRE y el .jar.
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
# Render inyecta PORT; Spring lo lee en server.port.
ENV PORT=8080
EXPOSE 8080
# Plan gratis: 512 MB de RAM.
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-XX:+UseSerialGC", "-Xss512k", "-jar", "app.jar"]
