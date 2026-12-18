<p align="center">
  <img src="assets/header-banner.svg" width="100%" alt="B. Charan Kumar Reddy: SWE / SDE, AI &amp; LLM infrastructure, data engineering. General Motors intern, B.Tech 2027 at SRMIST, Bengaluru, India. Open to SWE, AI/ML and data roles.">
</p>

<p align="center">
  <b>B.Tech CSE '27 · AI/ML &amp; Automation Intern @ General Motors · Distributed Systems, Backend &amp; LLM Infra</b>
</p>

<p align="center">
  <a href="https://bcharan.vercel.app/"><img alt="Portfolio" src="https://img.shields.io/badge/Portfolio-bcharan.vercel.app-111111?style=flat-square&amp;logo=vercel&amp;logoColor=white"></a>
  <a href="https://www.linkedin.com/in/b-charan-kumar-reddy/"><img alt="LinkedIn" src="https://img.shields.io/badge/LinkedIn-b--charan--kumar--reddy-0A66C2?style=flat-square&amp;logo=linkedin&amp;logoColor=white"></a>
  <a href="mailto:charan.workmaill@gmail.com"><img alt="Email" src="https://img.shields.io/badge/Email-charan.workmaill%40gmail.com-EA4335?style=flat-square&amp;logo=gmail&amp;logoColor=white"></a>
  <a href="https://leetcode.com/u/charan_red"><img alt="LeetCode" src="https://img.shields.io/badge/LeetCode-charan__red-FFA116?style=flat-square&amp;logo=leetcode&amp;logoColor=black"></a>
</p>

Final-year B.Tech CSE student in Bengaluru (graduating 2027), open to SDE-I / SWE-I, backend, AI/ML infrastructure,
data engineering and forward-deployed engineering roles. I build fault-tolerant backends, LLM orchestration systems
and streaming data pipelines, and I back each claim with a committed test, benchmark file or report.

### Experience

**General Motors Technical Center India** · AI & ML and Automation Engineer Intern, Manufacturing Engineering · Bengaluru

- Automated die-face creation for hood, fender, roof and door panels: **18 hours → 5 minutes per panel**.
- Built a CAD surface-quality validation tool (Python, NX Open) adopted by 7 engineers, saving **~47 hours/month** of manual review.

**Labmentix** · LLM inference

- Cut LLM inference latency by **36% (2.5 s → 1.6 s)** with INT8 quantization and prompt caching.
- Built an LLM-powered log-analysis service (FastAPI) that made root-cause triage **60% faster**.

<sub>Internship outcomes from internal tools. No internal code or data is public.</sub>

### Featured engineering systems

| Project | Problem & architecture | Stack | Measured result | Evidence |
| --- | --- | --- | --- | --- |
| **[RaftKV](https://github.com/charan-reddy-dev/raftkv)** | Key-value store replicated across 5 nodes by a from-scratch Raft: leader election, log replication, SQLite WAL persistence, snapshots and conflict-index backtracking. | Python asyncio · gRPC / Protobuf · SQLite | Commits writes with **2 of 5 nodes stopped**, after leader crash and failover. | [`test_fault_injection.py`](https://github.com/charan-reddy-dev/raftkv/blob/main/tests/test_fault_injection.py), runs in CI |
| **[NeuralGateway](https://github.com/charan-reddy-dev/neural-gateway)** | Multi-tenant LLM inference gateway with Redis Lua token-bucket rate limiting, EWMA latency routing, 3-state circuit breakers, semantic cache and Kafka audit logs. | FastAPI · Redis Lua · Kafka · Prometheus · Docker | `ruff` + `pytest` + `verify_suite.py` passing in CI; Locust harness included. | [`ci.yml`](https://github.com/charan-reddy-dev/neural-gateway/actions/workflows/ci.yml), [`verify_suite.py`](https://github.com/charan-reddy-dev/neural-gateway/blob/main/verify_suite.py) |
| **[Octoscale URL Shortener](https://github.com/charan-reddy-dev/Octoscale-URL-Shortener)** | URL shortener with Base62 Redis ID allocation, atomic Redis ZSET + Lua sliding-window rate limiting and async PostgreSQL pooling. | FastAPI · Redis · PostgreSQL · Docker | Cached redirects: **2,404.8 req/s**, p99 **219.9 ms**, **0% errors** (one machine, 30 s run). | [`results.json`](https://github.com/charan-reddy-dev/Octoscale-URL-Shortener/blob/main/benchmarks/results.json) |
| **[LakeFlow](https://github.com/charan-reddy-dev/lakeflow)** | Streaming CDC lakehouse (PostgreSQL → Debezium → Kafka → Spark Structured Streaming → Apache Iceberg → Trino) with LSN-guarded idempotent `MERGE` and Airflow maintenance. | PySpark · Kafka · Debezium · Iceberg · Trino · Airflow | **5 s micro-batches**; crash-replay after Iceberg commit before offset commit writes **0 duplicate rows**. | [`test_data_plane.py`](https://github.com/charan-reddy-dev/lakeflow/blob/main/tests/integration/test_data_plane.py), [Recorded Demo](https://charan-reddy-dev.github.io/lakeflow/) |
| **[Agent Orchestration System](https://github.com/charan-reddy-dev/Agent-Orchestration-System-)** | Human-in-the-loop multi-agent research runs with cited reports, reviewer loop and version-bound approval gates over PostgreSQL leases and checkpoints. | LangGraph · FastAPI · PostgreSQL · React | 20-client local load test: 6,800 reads, **0 errors, p99 183.9 ms**; `pg_dump` restore drill: 28 tables match. | [`local-load.json`](https://github.com/charan-reddy-dev/Agent-Orchestration-System-/blob/main/docs/operations/load-results/2026-11-04-local-load.json), [`restore-drill.json`](https://github.com/charan-reddy-dev/Agent-Orchestration-System-/blob/main/docs/operations/load-results/2026-11-04-restore-drill.json) |
| **[Vehicle Telemetry Anomaly Detection](https://github.com/charan-reddy-dev/Real-Time-Vehicle-Telemetry-Anomaly-Detection-Edge-ML-Optimization)** | Per-vehicle window models on synthetic telemetry, checkpointed PySpark streaming state and single-thread ONNX Runtime serving for edge-like CPU budgets. | XGBoost · scikit-learn · PySpark · ONNX Runtime · FastAPI | Window model **F1 0.962**; XGBoost ONNX **0.027 ms** mean (**37,367 pred/s**, −99.1% vs baseline). | [`model_evaluation.json`](https://github.com/charan-reddy-dev/Real-Time-Vehicle-Telemetry-Anomaly-Detection-Edge-ML-Optimization/blob/main/reports/model_evaluation.json), [`benchmark_results.json`](https://github.com/charan-reddy-dev/Real-Time-Vehicle-Telemetry-Anomaly-Detection-Edge-ML-Optimization/blob/main/reports/benchmark_results.json) |

More: [FeatureHub + DataGuard](https://github.com/charan-reddy-dev/featurehub-dataguard) (**1.62 ms p99** Redis feature store & **~355k rows/s** data quality gates) ·
[TicketLens](https://github.com/charan-reddy-dev/ticketlens) (IT ticket classification benchmark & PII-scrubbing FastAPI) ·
[DriveDocs](https://github.com/charan-reddy-dev/drivedocs) (document retrieval) ·
[Data Science Projects](https://github.com/charan-reddy-dev/Data-Science-Projects)

<sub>Each figure links to the committed file it comes from. Numbers were measured on one machine or a shared CI runner with synthetic or public data, as each repository's README states.</sub>

### Engineering capabilities

| Area | Tools |
| --- | --- |
| Languages | Python · C++ · Java · SQL · TypeScript |
| Backend & distributed systems | FastAPI · gRPC · Raft consensus · Redis (ZSET / Lua) · PostgreSQL · Kafka · REST APIs |
| AI / LLM infrastructure & data | LangGraph · Gemini / OpenAI / Groq APIs · FAISS · Pinecone · PyTorch · scikit-learn · XGBoost · ONNX Runtime · Spark · Iceberg · Airflow · Great Expectations |
| Cloud, DevOps & observability | Docker · GitHub Actions CI/CD · Prometheus · Azure · AWS · GCP · Git |

### Certifications

| Cloud | Data & AI |
| --- | --- |
| AWS Certified Developer – Associate | Databricks Certified Data Engineer Associate |
| Microsoft Azure Developer Associate (AZ-204) | IBM Data Engineering Professional Certificate |
| Google Cloud Associate Cloud Engineer | IIT Madras Data Science Certification |
