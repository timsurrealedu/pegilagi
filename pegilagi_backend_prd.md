# Backend Product Design & Requirements Document (PRD)
**Project Name:** Pegilagi  
**Document Type:** Backend Architecture & API Specifications  
**Document Version:** 1.0  
**Target Environment:** Cloud-Native (AWS / GCP), Microservices Architecture

---

## 1. Executive Summary
**Pegilagi** is a modern, nationalistic super-app designed to provide Motorcycle Transport (Pegi-Ride), Food Delivery (Pegi-Food), and Package Delivery (Pegi-Send). While the front-end embodies a patriotic Red-and-White theme and highly accessible UX, the **Backend** must ensure absolute reliability, ultra-low latency, and robust scalability. 

Key backend challenges include managing real-time geospatial data, orchestrating a conversational AI for seamless ordering, and maintaining a high-availability Emergency (SOS) system that triggers under strict SLAs.

---

## 2. System Architecture Overview

The backend will utilize a **Microservices Architecture** to ensure independent scaling of services (e.g., scaling the Ride service separately from the Food catalog during peak hours).

### 2.1 Core Components
* **API Gateway:** The single entry point for all mobile clients. Handles SSL termination, rate limiting, and request routing (GraphQL for complex data fetching, REST for standard CRUD, WebSockets for real-time).
* **Service Mesh:** Facilitates secure, observable communication between microservices (e.g., Istio).
* **Message Broker / Event Bus:** Apache Kafka or RabbitMQ for asynchronous event-driven communication (e.g., `Order_Created`, `Driver_Assigned`, `SOS_Triggered`).

---

## 3. Core Microservices

### 3.1 User & Identity Service
* **Responsibilities:** Authentication, authorization, profile management, and RBAC (User, Driver, Merchant, Admin).
* **Tech Stack:** Node.js / Go, PostgreSQL, Redis (Session caching).
* **Features:** * OTP-based login (SMS/WhatsApp) for high accessibility.
    * JWT (JSON Web Tokens) with short expiry and refresh token rotation.
    * Emergency contact management.

### 3.2 Geospatial & Dispatch Service
* **Responsibilities:** Tracking live driver locations, matching algorithms, and ETA calculations.
* **Architecture:**
    * Drivers emit GPS telemetry pings every 3-5 seconds via **MQTT** or **WebSockets**.
    * Live locations are stored in **Redis (Geospatial Indexes)** using `GEOADD` and queried using `GEORADIUS`.
* **Matchmaking Engine:** Asynchronous worker that listens to `Ride_Requested` events, queries Redis for the top 5 nearest drivers, applies routing constraints (traffic data via Google Maps/Mapbox API), and sends dispatch offers via push notifications.

### 3.3 Ordering & State Machine Service (Ride, Food, Send)
* **Responsibilities:** Handling the lifecycle of all transactions.
* **State Machine implementation:** `Pending -> Driver_Searching -> Accepted -> In_Progress -> Completed/Cancelled`.
* **Idempotency:** All API endpoints for order creation must require an Idempotency-Key header to prevent duplicate charges or orders due to poor network connectivity (a common issue in widespread archipelagos).

---

## 4. Feature Specifications

### 4.1 Pegi-AI: Conversational Ordering Engine
**Objective:** Allow users to order food or rides using natural language voice or text, responding with human-like, localized empathy.

* **Workflow Pipeline:**
    1. **Audio Ingestion:** Client streams audio via WebSockets to the backend.
    2. **Speech-to-Text (STT):** Processed via Whisper API or Google Cloud Speech-to-Text (tuned for local accents/languages).
    3. **NLU / Intent Extraction:** Text is fed into an LLM (e.g., GPT-4 / Claude 3) with a strict system prompt. The LLM acts as an orchestrator, extracting intent (`book_ride`, `order_food`), entities (pickup, drop-off, food items), and missing context.
    4. **Function Calling / Action Generation:** If intent is resolved, the LLM generates a structured JSON payload representing the order parameters.
    5. **API Fulfillment:** The AI microservice calls the internal *Ordering Service* to generate a draft order/quote.
    6. **Response Generation:** The LLM formulates a human-like confirmation (e.g., *"Okay, I've got a bike ready to take you to Sudirman for 15,000. Ready to book?"*).
    7. **Text-to-Speech (TTS):** Converted back to high-quality audio (e.g., ElevenLabs) and streamed to the client alongside the UI confirmation payload.

### 4.2 The Emergency (SOS) Protocol
**Objective:** A life-safety feature that must have the highest priority execution in the system, bypassing standard queues.

* **Trigger Mechanism:** A dedicated `/v1/emergency/trigger` REST endpoint, coupled with a persistent WebSocket fallback.
* **Backend Execution Flow (SLA < 500ms):**
    1. **Priority Queueing:** The SOS event is pushed to an isolated, high-priority Kafka topic (`cr1_emergency_events`).
    2. **Geofencing & Authority Routing:** Instantly queries the geospatial service to determine the user's exact jurisdiction and fetches local police/medical API hooks if available.
    3. **Automated Communications:** * Triggers an asynchronous worker (via Twilio/MessageBird) to SMS the user's pre-configured emergency contacts with a live-tracking URL.
        * Initiates an automated robocall to local authorities if configured for that region.
    4. **Live Data Escrow:** The driver/user session is locked. All telemetry (audio snippets if authorized, exact GPS trace, driver details) is snapshotted and stored in immutable, encrypted S3 buckets for evidentiary purposes.

---

## 5. Database & Storage Strategy

* **Relational Database (PostgreSQL):** Used for strict ACID transactions: User balances, order history, payment records, and merchant payouts.
* **NoSQL Database (MongoDB / DynamoDB):** Used for highly flexible, read-heavy data: Restaurant menus, item catalogs, and chat logs for the Pegi-AI.
* **In-Memory Cache (Redis):** Session tokens, rate limiting counters, driver live locations, and frequent ETA caching.
* **Data Warehouse (Snowflake / BigQuery):** Read-replicas stream data here via Debezium (CDC) for offline analytics, fraud detection, and AI model training.

---

## 6. Security, Resilience, and Compliance

### 6.1 Resilience for Emerging Markets
* **Circuit Breakers:** Implement Netflix Hystrix / Resilience4j patterns. If the AI service goes down, the app degrades gracefully to manual UI ordering without crashing the entire app.
* **Offline Modes:** Read-only caching of past orders and saved locations on the client, backed by robust backend synchronization APIs when connections are restored.

### 6.2 Security
* **Data Encryption:** All PII (Personally Identifiable Information), including phone numbers and home addresses, must be encrypted at rest using AES-256 and masked in backend logs.
* **Fraud Detection:** Implement basic heuristics (e.g., velocity checks on account creation, GPS spoofing detection by calculating unrealistic speed between pings) and flag anomalous behavior for manual review.

---
*End of Document*
