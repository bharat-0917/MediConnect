# 🏥 MediConnect — Comprehensive Project Documentation

---

## 📖 Table of Contents
1. [Executive Summary & Purpose](#1-executive-summary--purpose)
2. [Key Architecture & Core Principles](#2-key-architecture--core-principles)
3. [Technology Stack & System Dependencies](#3-technology-stack--system-dependencies)
4. [User Roles & Security Framework](#4-user-roles--security-framework)
5. [Complete Feature Matrix](#5-complete-feature-matrix)
   - [Patient Portal Features](#51-patient-portal-features)
   - [Doctor Portal Features](#52-doctor-portal-features)
   - [Telehealth & Video Consultation](#53-telehealth--video-consultation)
   - [AI Engine & Clinical Fallbacks](#54-ai-engine--clinical-fallbacks)
6. [Database Schema & Data Models](#6-database-schema--data-models)
7. [API Routes & Server Actions Directory](#7-api-routes--server-actions-directory)
8. [End-to-End Operational Workflows](#8-end-to-end-operational-workflows)
9. [Project Directory Structure](#9-project-directory-structure)
10. [Local Development & Setup Guide](#10-local-development--setup-guide)
11. [Future Roadmap & Extensibility](#11-future-roadmap--extensibility)

---

## 1. Executive Summary & Purpose

**MediConnect** is an integrated, full-stack digital healthcare and tele-consultation platform designed to bridge the gap between patients and verified medical specialists. The platform tackles fundamental inefficiencies in modern healthcare:

- **Chaotic Clinical Intake**: Doctors often spend the first 10–15 minutes of a consultation transcribing basic patient complaints and asking repetitive intake questions. MediConnect introduces an **AI-driven clinical triage assistant** that interviews the patient beforehand and presents doctors with a concise, pre-formatted clinical brief.
- **Complex Medical Terminology**: Diagnostic lab panels (blood tests, lipid profiles, metabolic panels) are dense and intimidate patients. MediConnect's **Lab Intelligence Engine** translates complex clinical markers into plain, understandable language and highlights abnormal readings.
- **Fragmented Medical Records**: Patient health records, chronic history, past surgeries, and immunizations are typically scattered across paper files and disparate systems. MediConnect centralizes this into a **Consolidated Electronic Health Record (EHR)**.
- **Instant Physical Check-in**: With **Dynamic Patient QR Codes**, doctors and clinics can instantly scan a patient's digital or physical health card using a standard camera/webcam to retrieve active medical files in seconds.
- **Confidential Mental Health Care**: Provides a private, empathetic conversational wellness space with zero doctor exposure to ensure complete patient peace of mind.

---

## 2. Key Architecture & Core Principles

MediConnect is architected on modern cloud-native standards, emphasizing performance, privacy, and clinical ergonomics:

1. **Next.js 14 App Router Architecture**:
   - Hybrid rendering leveraging React Server Components (RSC) for fast data fetching and Client Components for rich interactivity (live video, camera scanning, dynamic charts).
   - Server Actions for robust, mutation-safe backend transactions without boilerplate code.

2. **Zero-Trust Patient-Doctor Relationship Model**:
   - Doctors **cannot** browse or view any random patient record. A doctor is granted record access **only** when an active, confirmed appointment or connection exists (`canDoctorAccessPatient` authorization check).
   - Every doctor record view triggers an automatic entry in the `AccessLog` table, establishing a verifiable audit trail.

3. **High-Resilience Multi-Tier AI System**:
   - Uses Google Gemini API with automatic model fallbacks (`gemini-3.5-flash`, `gemini-3.6-flash`, `gemini-flash-latest`, `gemma-4-26b-a4b-it`).
   - If cloud AI services are unreachable or API limits are reached, the platform seamlessly falls back to a **local rule-based clinical triage engine** and **crisis detection engine**, guaranteeing that critical health systems remain functional 24/7.

4. **Privacy-Preserving Mental Wellness**:
   - Mental wellness chat sessions are strictly quarantined from general EHR exports and cannot be viewed by consulting doctors, removing psychological barriers for patients seeking support.

---

## 3. Technology Stack & System Dependencies

### 3.1 Frontend Layer
| Technology | Version | Purpose |
| :--- | :--- | :--- |
| **Next.js** | `14.2.35` | React Framework with App Router, server-side rendering, and API routes |
| **React & React DOM** | `18.x` | UI Component library with concurrent rendering |
| **TypeScript** | `5.x` | Static type checking and robust clinical interface contracts |
| **Tailwind CSS** | `3.4.1` | Utility-first responsive styling with custom healthcare color palette |
| **Lucide React** | `1.31.0` | Vector iconography for clinical tools and navigation |
| **Recharts** | `3.10.1` | Interactive, responsive charting for patient vitals (BP, glucose, heart rate) |
| **html5-qrcode** | `2.3.8` | Cross-platform camera scanner for patient QR cards |
| **qrcode.react** | `4.2.0` | High-density SVG/Canvas QR code generation for digital ID cards |
| **jspdf** | `4.2.1` | Client-side official PDF generation for prescriptions and health cards |
| **React Hook Form & Zod** | `7.48.0` / `3.22.0` | Type-safe form handling, input schemas, and data validation |

### 3.2 Backend & Data Layer
| Technology | Version | Purpose |
| :--- | :--- | :--- |
| **NextAuth.js (Auth.js)** | `5.0.0-beta.28` | Authentication supporting Credentials provider, custom JWTs, and session cookies |
| **@auth/prisma-adapter**| `1.0.0` | NextAuth database adapter syncing users and sessions directly into Prisma |
| **Prisma ORM** | `5.0.0` | Type-safe database client and schema migration system |
| **SQLite / PostgreSQL** | — | Lightweight embedded SQLite for development; schema designed for instant Postgres deployment |
| **bcryptjs** | `3.0.3` | Salted password hashing for credentials-based authentication |

### 3.3 Artificial Intelligence & External Integrations
| Service | Implementation | Purpose |
| :--- | :--- | :--- |
| **Google Gemini API** | REST / v1beta | Powers Symptom Checker triage and Lab Report plain-language analysis |
| **Local Clinical Triage** | In-memory rules (`lib/gemini.ts`) | Fallback emergency detector, duration extractor, and triage builder |
| **Jitsi Meet / WebRTC** | `meet.jit.si` embed | High-definition, encrypted peer-to-peer video rooms for virtual consults |

---

## 4. User Roles & Security Framework

MediConnect implements strict **Role-Based Access Control (RBAC)** across three distinct role categories:

```
                  ┌────────────────────────┐
                  │    User (Base Model)   │
                  └───────────┬────────────┘
                              │
            ┌─────────────────┴─────────────────┐
            ▼                                   ▼
 ┌─────────────────────┐             ┌─────────────────────┐
 │   PATIENT Profile   │             │   DOCTOR Profile    │
 ├─────────────────────┤             ├─────────────────────┤
 │ • Date of Birth     │             │ • Specialization    │
 │ • Blood Group       │             │ • License Number    │
 │ • Emergency Contact │             │ • Hospital Affil.   │
 │ • Vitals & Metrics  │             │ • Consultation Fee  │
 │ • Vaccine Schedule  │             │ • Verification Flag │
 │ • Guardian Account  │             │ • Available Slots   │
 └─────────────────────┘             └─────────────────────┘
```

### Role Summary:
1. **Patient (`PATIENT`)**:
   - Access to personal dashboard, AI symptom checker, lab uploads, health metrics tracker, vaccine schedule, and prescription history.
   - Can search verified doctors, book consultation slots, and download their personal QR Health Card.
   - Ability to manage dependent profiles (children/elderly parents) under a single guardian account.
2. **Doctor (`DOCTOR`)**:
   - Must be verified by administrators (`isVerified: true`) before appearing in patient searches or accepting bookings.
   - Can define weekly availability slots and manage consultation schedules.
   - Equipped with a camera-driven QR scanner to instantly bring up a patient's consolidated EHR during in-person visits.
   - Can issue digitally signed prescriptions with medication dosage, frequency, duration, and download official PDF copies.
   - Can join video consultations and document clinical notes.
3. **Administrator (`ADMIN`)**:
   - Platform verification authority for physician credentials and license validation.

### Security & Privacy Enforcements:
- **Middleware Guard**: `middleware.ts` intercepts incoming requests, verifying session tokens and preventing unauthorized cross-role navigation (e.g., preventing patients from accessing `/doctor/*`).
- **Connection Authorization (`lib/access.ts`)**: `canDoctorAccessPatient()` ensures that records can only be read if an active `DoctorPatientConnection` exists.
- **Audit Trails**: Every file review, biometric inspection, or record check creates a timestamped `AccessLog` row to ensure transparent accountability.

---

## 5. Complete Feature Matrix

### 5.1 Patient Portal Features

```
Patient Portal
 ├── 📊 Dashboard Overview (Upcoming appointments, active prescriptions, recent reports)
 ├── 💬 AI Symptom Checker (Guided triage chat, urgency tagging, clinical brief)
 ├── 🔬 Lab Report Intelligence (PDF upload, biochemical marker breakdown, anomalies)
 ├── 🩺 Find Doctor (Specialty filters, doctor ratings, real-time slot booking)
 ├── 📈 Health & Vitals Tracker (BP, Glucose, Heart Rate, Weight, Target Goals)
 ├── 🧘 Mental Wellness Listener (Confidential AI chat, 4-7-8 breathing, SOS helpline)
 ├── 👶 Universal Immunization Tracker (UIP vaccine schedules, status tracking)
 ├── 💊 Digital Prescriptions (Official signed dosage charts, instant PDF download)
 └── 🪪 QR Health Card (Unique QR identifier, printable & downloadable health badge)
```

1. **AI Symptom Checker (`/patient/dashboard/symptom-checker`)**:
   - Engaging chat interface where patients describe their discomfort.
   - Prompts for onset, duration, and pain scale (1–10).
   - Detects medical emergencies (chest pain, breathing difficulties, unconsciousness) and immediately surfaces 911 / 112 emergency alerts.
   - At consultation conclusion, compiles an organized clinical brief that is automatically attached to the patient's appointment record for the doctor to review.

2. **Lab Intelligence & PDF Analyzer (`/patient/dashboard/lab-reports`)**:
   - Drag-and-drop diagnostic file upload supporting PDFs, PNGs, and JPEGs.
   - AI extracts laboratory analytes (e.g., Total Cholesterol, LDL, HDL, Triglycerides, HbA1c, Creatinine, Platelet count).
   - Generates a plain-language summary answering: *"What does this mean for my body?"*
   - Color-coded anomaly tags highlight values exceeding standard reference intervals.

3. **Find Doctors & Schedule Appointments (`/patient/dashboard/find-doctor`)**:
   - Searchable directory of verified medical specialists categorized by department (Cardiology, Dermatology, Pediatrics, General Medicine, etc.).
   - Displays consultation fees, hospital affiliations, qualifications, and real-time open slots.
   - Allows booking either **In-Person** or **Virtual (Video)** consultations.

4. **Biometric Health Tracker (`/patient/dashboard/health-tracker`)**:
   - Longitudinal tracking for:
     - Blood Pressure (Systolic / Diastolic)
     - Blood Glucose (Fasting / Post-prandial)
     - Body Weight & BMI
     - Heart Rate (BPM)
     - Daily Steps & Sleep Duration
   - Interactive charts powered by Recharts with status badges (*Optimal*, *Elevated*, *Action Needed*).
   - Configurable target goals to keep patients on track.

5. **Confidential Mental Wellness Listener (`/patient/dashboard/mental-wellness`)**:
   - A judgment-free conversational sanctuary designed for emotional decompression.
   - Integrated with mindfulness tools such as interactive **4-7-8 guided breathing exercises**.
   - Built-in crisis safety nets: keywords relating to self-harm immediately trigger official 24/7 crisis lifelines (988, Crisis Text Line 741741).
   - **Guaranteed Isolation**: None of the conversations in this module are saved to general EHR or accessible by consulting doctors.

6. **Universal Immunization Programme Tracker (`/patient/dashboard/vaccine-tracker`)**:
   - Pre-loaded with national pediatric and adult vaccination schedules (BCG, OPV, Hepatitis B, Pentavalent, Rotavirus, Measles, DTP, Td).
   - Displays immunization status badges: *Completed*, *Upcoming*, *Due Now*, or *Missed*.
   - Allows logging administering physicians and dates.

7. **Digital Prescriptions (`/patient/dashboard/prescriptions`)**:
   - Displays all historical and active medication courses.
   - Outlines exact medicine names, dosage (mg/ml), administration frequency (e.g., *1-0-1 after meals*), and treatment duration.
   - One-click PDF download formatted with physician license credentials and clinic stamps.

8. **Digital Health Card & QR Code (`PatientQRCode.tsx` & `DownloadCardButton.tsx`)**:
   - Displays the patient's unique QR code containing their verified patient profile token.
   - Exports a clean, printable medical ID card containing emergency contact, blood group, allergies, and quick-scan QR for instant clinic check-in.

---

### 5.2 Doctor Portal Features

```
Doctor Portal
 ├── 📊 Clinic Dashboard (Daily appointment queue, pending verifications, quick metrics)
 ├── 📷 QR Patient Scanner (Instant patient identification via device camera)
 ├── 📅 Availability Scheduler (Configure available slots, virtual or clinic visits)
 ├── 📋 Appointment Management (Approve requests, mark completed, launch video)
 ├── 📁 Consolidated Patient EHR View:
 │     ├── 🩺 Diagnostic Overview & AI Symptom Brief
 │     ├── 🏥 Medical Records (Surgeries, Chronic Diseases, Rare Conditions, Allergies)
 │     ├── 🧪 Patient Lab Reports & Flagged Anomalies
 │     ├── 📈 Patient Longitudinal Vitals Curves
 │     └── 👶 Immunization History
 ├── ✍️ Digital Prescription Pad (Add medication items, sign with license, export PDF)
 └── 🛡️ Access Audit Logging (Automatic tracking of doctor record interactions)
```

1. **Doctor Verification Workflow (`/doctor/dashboard`)**:
   - Doctors register with their license number, medical council details, qualifications, and hospital affiliations.
   - Platform displays verification status (`isVerified: true/false`). Unverified practitioners cannot book appointments until reviewed.

2. **Availability & Slot Builder (`/doctor/availability`)**:
   - Create and customize consultation availability by specifying start and end times.
   - Manages booked vs. available slots automatically when appointments are confirmed or cancelled.

3. **QR Patient Scanner (`QRScannerModal.tsx`)**:
   - Uses `html5-qrcode` to access the doctor's webcam or smartphone camera.
   - Instantly scans the patient's physical or digital QR code.
   - Resolves the patient's ID and securely opens their consolidated medical record without manual search.

4. **Consolidated Patient Record View (`/doctor/dashboard/patients/[patientId]`)**:
   - Aggregates the patient's complete history into a single clinical workspace:
     - **Pre-Visit AI Brief**: Reviews the patient's AI symptom check session before the call begins.
     - **Medical Conditions & Operations**: Categorized clinical entries:
       - *Surgeries & Operations* (e.g., Appendectomy, CABG)
       - *Chronic Conditions* (e.g., Type 2 Diabetes, Hypertension)
       - *Rare Conditions* (e.g., Guillain-Barré Syndrome)
       - *Allergies & Past Illnesses*
     - **Vitals & Trends**: View historical graphs of patient-recorded blood pressure, glucose, and heart rate.
     - **Diagnostic Reports**: Access all patient-uploaded lab files with AI anomaly flags already identified.

5. **Digital Prescription Pad (`/doctor/dashboard/patients/[patientId]/prescribe`)**:
   - Doctors can construct multi-item prescriptions with specific medicine names, dosages, frequencies, and durations.
   - Generates an official prescription with license numbers and digital timestamps, which is instantly delivered to the patient's portal and downloadable via PDF.

---

### 5.3 Telehealth & Video Consultation

- **Route**: `/consultation/[appointmentId]`
- **Technology**: Encrypted WebRTC powered by Jitsi Meet integration (`ConsultationView.tsx`).
- **Features**:
  - Secure, auto-provisioned room key tied to the appointment ID.
  - Side-by-side clinical interface:
    - **Left Screen**: Real-time high-definition video conference with audio, video toggle, and screen-sharing capability.
    - **Right Screen**: Real-time clinical notes pad allowing the physician to type diagnosis, impressions, and orders during the call.
  - Direct submission via `saveConsultationNotes` Server Action updates the appointment status to `COMPLETED` and commits notes to the patient's medical file.

---

### 5.4 AI Engine & Clinical Fallbacks

Located in `lib/gemini.ts`, the AI subsystem employs multi-tiered resiliency:

```
                  ┌────────────────────────────────────────┐
                  │    Incoming Patient Query / Lab File   │
                  └───────────────────┬────────────────────┘
                                      │
                         Is GEMINI_API_KEY valid?
                                      │
                     ┌────────────────┴────────────────┐
                    YES                               NO
                     ▼                                 ▼
         ┌────────────────────────┐       ┌────────────────────────┐
         │ Query Gemini Cloud API │       │ Fallback: Local Engine │
         │   (Auto-cycle models)  │       │  - Red Flag Emergency  │
         └───────────┬────────────┘       │  - Turn-based Intake   │
                     │                    │  - Local Triage Report │
             Did request succeed?         └────────────────────────┘
                     │
            ┌────────┴────────┐
           YES                NO
            ▼                 ▼
   Return AI Summary    Switch to Local
                         Rule Engine
```

1. **Candidate Cloud Models**:
   - `gemini-3.5-flash`
   - `gemini-3.6-flash`
   - `gemma-4-26b-a4b-it`
   - `gemini-flash-latest`

2. **Emergency Red Flag Filter**:
   - Queries are scanned for life-threatening keywords (e.g., *chest pain*, *cannot breathe*, *severe bleeding*, *unconscious*).
   - If detected, the system immediately returns an urgent safety warning directing the user to emergency services (911 / 112).

3. **Local Rule-Based Triage (`generateLocalTriageReply` & `generateLocalTriageSummary`)**:
   - Operates entirely offline without external network dependency.
   - Implements structured turn-based inquiry (Turn 1: Duration & Onset; Turn 2: Severity & Temperature; Turn 3: Pre-existing conditions).
   - Synthesizes formatted clinical triage summaries detailing Chief Complaint, Duration, Associated Symptoms, and Urgency Level.

4. **Empathetic Wellness Listener (`generateLocalWellnessReply`)**:
   - Detects crisis and self-harm keywords, providing direct helpline contacts.
   - Delivers calming cognitive grounding and breathing exercises for anxiety and stress.

---

## 6. Database Schema & Data Models

The SQLite database (managed via `prisma/schema.prisma`) comprises 14 relational models:

```mermaid
erDiagram
    User ||--o| DoctorProfile : "has"
    User ||--o| PatientProfile : "has"
    User ||--o{ Account : "authenticates"
    User ||--o{ Session : "holds"
    User ||--o{ LabReport : "uploads"

    DoctorProfile ||--o{ AvailableSlot : "offers"
    DoctorProfile ||--o{ DoctorPatientConnection : "connects"
    DoctorProfile ||--o{ Appointment : "attends"
    DoctorProfile ||--o{ Prescription : "issues"
    DoctorProfile ||--o{ MedicalRecord : "authors"
    DoctorProfile ||--o{ AccessLog : "logs"

    PatientProfile ||--o{ DoctorPatientConnection : "connects"
    PatientProfile ||--o{ Appointment : "books"
    PatientProfile ||--o{ Prescription : "receives"
    PatientProfile ||--o{ LabReport : "owns"
    PatientProfile ||--o{ SymptomCheckSession : "records"
    PatientProfile ||--o{ MentalHealthSession : "converses"
    PatientProfile ||--o{ HealthMetric : "tracks"
    PatientProfile ||--o{ VaccineRecord : "maintains"
    PatientProfile ||--o{ MedicalRecord : "holds"
    PatientProfile ||--o{ AccessLog : "audited"

    Appointment ||--o| Consultation : "conducts"
    Appointment ||--o| SymptomCheckSession : "linked to"
    Appointment ||--o{ Prescription : "generates"
```

### Model Reference Table:

| Model | Primary Purpose | Key Fields |
| :--- | :--- | :--- |
| `User` | Core authentication and credentials entity | `id`, `name`, `email`, `passwordHash`, `role` (`PATIENT` \| `DOCTOR` \| `ADMIN`) |
| `DoctorProfile` | Physician clinical identity and credentials | `specialization`, `qualifications`, `licenseNumber`, `consultationFee`, `isVerified` |
| `PatientProfile` | Patient demographics and health profile | `dateOfBirth`, `gender`, `bloodGroup`, `emergencyContact`, `goals`, `guardianUserId` |
| `AvailableSlot` | Doctor scheduling slots | `start`, `end`, `isBooked` |
| `DoctorPatientConnection` | Authorization link between doctor and patient | `status` (`PENDING` \| `ACTIVE` \| `ENDED`) |
| `Appointment` | Scheduled consultations | `scheduledAt`, `status` (`REQUESTED` \| `CONFIRMED` \| `COMPLETED` \| `CANCELLED`), `type` (`IN_PERSON` \| `VIRTUAL`), `reasonForVisit` |
| `Consultation` | Virtual visit details | `videoRoomId`, `doctorNotes`, `startedAt`, `endedAt` |
| `Prescription` | Issued medication courses | `medicines` (JSON), `issuedAt`, `pdfUrl` |
| `LabReport` | Diagnostic test files & AI analysis | `fileUrl`, `fileType`, `aiSummary`, `aiFlaggedAnomalies`, `analysisStatus` |
| `SymptomCheckSession` | Pre-visit AI triage chat history | `conversationLog` (JSON), `aiSummary` |
| `MentalHealthSession` | Private patient wellness conversations | `conversationLog` (JSON), `createdAt` |
| `HealthMetric` | Biometric measurements | `type` (`WEIGHT` \| `BLOOD_PRESSURE` \| `BLOOD_SUGAR` \| `SLEEP` \| `STEPS` \| `HEART_RATE`), `value` (JSON) |
| `VaccineRecord` | Universal Immunization Programme logs | `vaccineName`, `doseNumber`, `scheduledDate`, `administeredDate`, `status` |
| `MedicalRecord` | Longitudinal clinical entries | `category` (`SURGERY_OPERATION` \| `CHRONIC_CONDITION` \| `RARE_CONDITION` \| `PAST_DISEASE` \| `ALLERGY`), `title`, `description`, `status` |
| `AccessLog` | HIPAA-like compliance audit log | `doctorId`, `patientId`, `accessedAt` |

---

## 7. API Routes & Server Actions Directory

### 7.1 REST API Routes (`/app/api/`)

#### AI Endpoints:
- `POST /api/ai/symptom-checker`: Processes conversational symptom messages; generates triage advice and clinical briefs using Gemini or local fallback.
- `POST /api/ai/mental-wellness`: Handles private supportive mental wellness conversations and crisis detection.

#### Patient Endpoints:
- `GET /api/patient/profile`: Fetches demographic, contact, and emergency details of the logged-in patient.
- `GET /api/patient/doctors` & `GET /api/patient/doctors/[id]`: Lists verified practitioners, specialties, fees, and doctor profile details.
- `GET, POST /api/patient/appointments`: Lists user's scheduled visits; submits new appointment booking requests.
- `GET, POST /api/patient/lab-reports`: Retrieves diagnostic history; uploads and triggers AI analysis on new lab files.
- `POST /api/patient/lab-reports/upload`: Multi-part form handler for physical lab document uploads.
- `GET, POST /api/patient/health-metrics`: Logs and queries biometrics (Blood Pressure, Glucose, Weight, Heart Rate).
- `GET /api/patient/prescriptions`: Lists active and historical signed prescriptions.
- `GET /api/patient/access-logs`: Provides the patient with a transparent audit log of which doctors accessed their files.
- `GET, POST /api/patient/dependents`: Manages child and elderly dependent profiles under a guardian.

#### Doctor Endpoints:
- `GET /api/doctor/verification-status`: Checks whether the doctor's license has been validated by an admin.
- `GET, POST /api/doctor/slots`: Fetches and adds available consultation appointment slots.
- `GET /api/doctor/appointments`: Fetches the doctor's pending and upcoming appointment schedule.
- `POST /api/doctor/scan-patient`: Decodes scanned QR token and verifies active connection.
- `GET, POST /api/doctor/medical-records`: Retrieves and records clinical conditions, surgeries, and chronic diagnoses into patient charts.
- `GET, POST /api/doctor/prescriptions`: Issues digital prescriptions.
- `POST /api/doctor/prescriptions/upload-pdf`: Generates and caches compiled PDF prescription copies.

### 7.2 Server Actions (`/app/actions/`)
- `appointment.ts`:
  - `saveConsultationNotes(doctorUserId, appointmentId, notes)`: Atomically updates consultation notes and marks the appointment `COMPLETED`.
  - `updateAppointmentStatus(appointmentId, status)`: Confirms or cancels appointments.
- `health.ts`:
  - Server-side validation and atomic insertion of health vitals and vaccination entries.
- `auth.ts`:
  - User registration, password hashing with bcrypt, and profile initialization.

---

## 8. End-to-End Operational Workflows

### 8.1 Workflow A: Patient AI Triage to Virtual Consultation
```
1. Patient feels unwell -> Opens AI Symptom Checker.
2. AI converses with patient -> Extracts chief complaint, onset, and pain severity.
3. AI generates Clinical Brief -> Patient reviews and confirms.
4. Patient books Virtual Slot with specialist -> Brief is attached to the Appointment.
5. Scheduled time arrives -> Doctor and Patient enter /consultation/[appointmentId].
6. Doctor reviews AI brief -> Conducts video call -> Records clinical impressions.
7. Doctor issues Digital Prescription -> Patient downloads signed PDF immediately.
```

### 8.2 Workflow B: Clinic Check-in via QR Code
```
1. Patient arrives at clinic -> Shows QR Health Card on phone or printed card.
2. Doctor/Receptionist clicks "Scan Patient QR" -> Device camera activates.
3. Camera scans QR code -> Decodes unique patient token.
4. System verifies authorization -> Redirects directly to Patient's Consolidated EHR.
5. Doctor views past surgeries, chronic illnesses, and allergies with zero paperwork.
6. Access event is recorded in the AccessLog audit table.
```

### 8.3 Workflow C: Lab Report Plain-Language Analysis
```
1. Patient receives blood test PDF -> Uploads to Lab Intelligence portal.
2. System parses document -> Passes text and values to Gemini AI engine.
3. AI detects values (e.g., HbA1c 7.2%, LDL 160 mg/dL).
4. AI generates:
   - Plain-Language Explanation (What is HbA1c?)
   - Color-coded Anomaly Badges (Flagged as Above Normal Range)
   - Questions to Ask Your Doctor during next consult.
5. Report is permanently linked to Patient EHR for doctor inspection.
```

---

## 9. Project Directory Structure

```
F:\Mediconnect
├── app/
│   ├── actions/                   # Next.js Server Actions (appointments, auth, health)
│   ├── api/                       # REST API Routes (AI, auth, doctor, patient)
│   │   ├── ai/                    # Symptom checker and mental wellness APIs
│   │   ├── auth/                  # NextAuth handler route
│   │   ├── doctor/                # Doctor management and clinical APIs
│   │   └── patient/               # Patient metrics, appointments, and report APIs
│   ├── auth/                      # Authentication pages
│   │   ├── doctor/                # Doctor login & registration page
│   │   └── patient/               # Patient login & registration page
│   ├── consultation/              # Virtual tele-consultation room
│   │   └── [appointmentId]/       # WebRTC video room & real-time doctor notes
│   ├── doctor/                    # Doctor Portal
│   │   ├── availability/          # Slot builder and calendar management
│   │   └── dashboard/             # Main doctor dashboard, QR scanner, patient EHR
│   │       ├── appointments/      # Appointment schedule management
│   │       └── patients/[patientId]/ # Consolidated EHR viewer & prescription pad
│   ├── patient/                   # Patient Portal
│   │   └── dashboard/             # Main patient dashboard & QR code card
│   │       ├── find-doctor/       # Doctor search & booking interface
│   │       ├── health-tracker/    # Biometric charts & goal tracker
│   │       ├── lab-reports/       # Lab PDF upload & AI analysis viewer
│   │       ├── mental-wellness/   # Confidential mental wellness listener
│   │       ├── prescriptions/     # Prescription history & PDF downloads
│   │       ├── symptom-checker/   # AI-guided symptom intake chat
│   │       └── vaccine-tracker/   # UIP Immunization scheduler
│   ├── globals.css                # Global Tailwind CSS and styling variables
│   ├── layout.tsx                 # Root layout with fonts and metadata
│   ├── page.tsx                   # Public landing page with features & hero
│   └── providers.tsx              # SessionProvider and global contexts
├── components/                    # Shared reusable React UI components
├── lib/
│   ├── access.ts                  # Access control & connection validator
│   ├── auth.config.ts             # NextAuth routing and callback configuration
│   ├── auth.ts                    # NextAuth provider definitions & password verification
│   ├── gemini.ts                  # Gemini API client & local clinical triage engine
│   └── prisma.ts                  # Global Prisma client singleton
├── prisma/
│   ├── dev.db                     # SQLite database file
│   ├── migrations/                # Database migration history files
│   └── schema.prisma              # Database schema definitions (14 models)
├── public/                        # Static assets, icons, and illustrations
├── types/                         # TypeScript ambient and module declarations
├── middleware.ts                  # Next.js route protection & role guard
├── package.json                   # Project dependencies and script definitions
├── tailwind.config.ts             # Tailwind CSS theme configuration
└── tsconfig.json                  # TypeScript compiler settings
```

---

## 10. Local Development & Setup Guide

### 10.1 Prerequisites
- **Node.js**: `v18.17.0` or higher
- **Package Manager**: `pnpm` (recommended), `npm`, or `yarn`

### 10.2 Environment Configuration
Create a `.env` file in the root directory:

```env
# Database connection string (SQLite for local dev)
DATABASE_URL="file:./dev.db"

# NextAuth secret key for encrypting session cookies (Generate with: openssl rand -base64 32)
AUTH_SECRET="your-super-secret-auth-key-at-least-32-chars"
NEXTAUTH_URL="http://localhost:3000"

# Google Gemini API Key for AI Triage and Lab Analysis
GEMINI_API_KEY="AIzaSyYourGeminiApiKeyHere"
```

> **Note**: If `GEMINI_API_KEY` is not provided, MediConnect will automatically fallback to the built-in local clinical triage engine.

### 10.3 Installation & Database Initialization

```bash
# 1. Install dependencies
pnpm install

# 2. Generate Prisma Client
npx prisma generate

# 3. Apply database migrations
npx prisma migrate dev

# 4. Start the development server
pnpm dev
```

Visit [http://localhost:3000](http://localhost:3000) to view the application.

---

## 11. Future Roadmap & Extensibility

- **PostgreSQL / MySQL Migration**: Prisma schema is pre-configured with SQLite-safe string enums and JSON fields, enabling migration to managed PostgreSQL (Supabase/Neon/AWS RDS) by changing the provider in `schema.prisma`.
- **ABDM / FHIR Compliance**: Extend models to adhere to HL7 FHIR and Ayushman Bharat Digital Mission (ABDM) standards for national health stack integration.
- **Automated SMS & WhatsApp Reminders**: Integrate Twilio or WhatsApp Business API for appointment reminders and prescription delivery.
- **Wearable Device Sync**: Web Bluetooth API / Apple HealthKit / Google Health Connect integrations for continuous biometric streaming.

---

*MediConnect Documentation — Generated for the MediConnect Healthcare Platform.*
