# =========================================================================
# Multi-Stage Production Dockerfile for BuildTwin 360 Backend
# Stage 1: Build & Package JAR with Eclipse Temurin JDK 17
# Stage 2: Hardened Runtime with Eclipse Temurin JRE 17 & Unprivileged User
# =========================================================================

# --- Stage 1: Build ---
FROM eclipse-temurin:17-jdk-jammy AS builder
WORKDIR /workspace

# Copy maven wrapper and pom.xml first for dependency caching
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x ./mvnw && ./mvnw dependency:go-offline -B

# Copy source code and build production artifact
COPY src/ src/
RUN ./mvnw clean package -DskipTests -B

# --- Stage 2: Runtime ---
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app

# Security: Create non-root system user and group
RUN groupadd -r appgroup && useradd -r -g appgroup -s /bin/false appuser

# Copy built executable JAR from builder stage
COPY --from=builder /workspace/target/BuildTwin-360-*.jar /app/app.jar

# Create directory for local upload fallback storage and assign ownership
RUN mkdir -p /app/uploads && chown -R appuser:appgroup /app

USER appuser

EXPOSE 8080

# Production JVM flags with container awareness, cgroup memory limits, and G1GC
ENV JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -XX:+UseG1GC -XX:+ExitOnOutOfMemoryError -Djava.security.egd=file:/dev/./urandom"

HEALTHCHECK --interval=30s --timeout=5s --start-period=45s --retries=3 \
  CMD curl -f http://localhost:8080/actuator/health || exit 1

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]

