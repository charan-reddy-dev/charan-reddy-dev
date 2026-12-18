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
and data pipelines, and I back each claim with a committed test, benchmark file or report.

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
| **[Agent Orchestration System](https://github.com/charan-reddy-dev/Agent-Orchestration-System-)** | Human-in-the-loop multi-agent research runs with cited reports, a reviewer loop and version-bound approval gates. PostgreSQL is the only coordination medium: leases, fencing tokens and checkpoints let workers survive crashes. | LangGraph · FastAPI · PostgreSQL · React | Local load test, 20 clients, fake agents (platform overhead only): 6,800 API reads, **0 errors, p99 183.9 ms**. `pg_dump` restore drill: 28 tables, fingerprints match. | [`local-load.json`](https://github.com/charan-reddy-dev/Agent-Orchestration-System-/blob/main/docs/operations/load-results/2026-11-04-local-load.json), [`restore-drill.json`](https://github.com/charan-reddy-dev/Agent-Orchestration-System-/blob/main/docs/operations/load-results/2026-11-04-restore-drill.json) |
| **[RaftKV](https://github.com/charan-reddy-dev/raftkv)** | Key-value store replicated across 5 nodes by a from-scratch Raft: leader election, log replication, conflict-index backtracking. Learning implementation; reads are not yet linearizable. | Python asyncio · gRPC / Protobuf | A write still **commits with 2 of 5 nodes stopped**, after leader crash and failover. | [`test_fault_injection.py`](https://github.com/charan-reddy-dev/raftkv/blob/main/tests/test_fault_injection.py), runs in CI |
| **[Octoscale URL Shortener](https://github.com/charan-reddy-dev/Octoscale-URL-Shortener)** | URL shortener with atomic Redis ZSET + Lua sliding-window rate limiting and async PostgreSQL connection pooling. | FastAPI · Redis · PostgreSQL · Docker | Cached redirects: **2,404.8 req/s**, p99 219.9 ms, 0% errors (one machine, 30 s run). | [`results.json`](https://github.com/charan-reddy-dev/Octoscale-URL-Shortener/blob/main/benchmarks/results.json) |
| **[FeatureHub + DataGuard](https://github.com/charan-reddy-dev/featurehub-dataguard)** | ML feature store with point-in-time joins, plus data-quality gates: 25 versioned YAML data contracts, Great Expectations and OpenLineage across 26 Airflow pipeline definitions. | Airflow · Great Expectations · Redis · OpenLineage | Redis feature lookups **p99 1.62 ms**; 100k rows × 15 checks validated in 281 ms (**≈355k rows/s**). | [`final_results.json`](https://github.com/charan-reddy-dev/featurehub-dataguard/blob/main/featurehub/benchmarks/final_results.json), [`final_quality_results.json`](https://github.com/charan-reddy-dev/featurehub-dataguard/blob/main/dataguard/benchmarks/final_quality_results.json) |
| **[TicketLens](https://github.com/charan-reddy-dev/ticketlens)** | IT ticket classification into ITIL categories, comparing TF-IDF + LR, a Keras CNN and DistilBERT + LoRA on the same 3,563-ticket test set; FastAPI service with PII scrubbing. | scikit-learn · Keras · PyTorch / PEFT · FastAPI | Macro-F1 **0.835** for TF-IDF + LR at 0.8 ms p50, vs 0.779 for DistilBERT + LoRA at 57 ms. | [`model_comparison.json`](https://github.com/charan-reddy-dev/ticketlens/blob/main/reports/model_comparison.json) |
| **[Vehicle Telemetry Anomaly Detection](https://github.com/charan-reddy-dev/Real-Time-Vehicle-Telemetry-Anomaly-Detection-Edge-ML-Optimization)** | Per-vehicle window models on synthetic telemetry, checkpointed PySpark streaming state and ONNX Runtime serving for an edge-like CPU budget. | XGBoost · scikit-learn · PySpark · ONNX Runtime · FastAPI | Window model **F1 0.962** on the synthetic test split; ONNX Runtime gives **4.6×** RandomForest throughput. | [`model_evaluation.json`](https://github.com/charan-reddy-dev/Real-Time-Vehicle-Telemetry-Anomaly-Detection-Edge-ML-Optimization/blob/main/reports/model_evaluation.json), [`benchmark_results.json`](https://github.com/charan-reddy-dev/Real-Time-Vehicle-Telemetry-Anomaly-Detection-Edge-ML-Optimization/blob/main/reports/benchmark_results.json) |

More: [LakeFlow](https://github.com/charan-reddy-dev/lakeflow) (Debezium → Kafka → Spark → Iceberg CDC lakehouse) ·
[DriveDocs](https://github.com/charan-reddy-dev/drivedocs) (document retrieval) ·
[NeuralGateway](https://github.com/charan-reddy-dev/neural-gateway) (LLM gateway prototype) ·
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
