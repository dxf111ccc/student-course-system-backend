FROM eclipse-temurin:21-jdk-alpine
WORKDIR /app
COPY target/student-course-system-1.0.0.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-Dfile.encoding=UTF-8", "-jar", "app.jar"]
