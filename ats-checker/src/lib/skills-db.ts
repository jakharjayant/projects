// Curated skills database for ATS matching.
// Order matters only for display; matching is case-insensitive and uses word-boundary regex.
export const SKILLS_DB: string[] = [
  // Languages
  "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "C", "Go", "Rust", "Ruby",
  "PHP", "Swift", "Kotlin", "Scala", "R", "MATLAB", "Perl", "Dart", "Elixir", "Haskell",
  "Objective-C", "Shell", "Bash", "PowerShell", "Lua", "Groovy", "SQL", "PL/SQL", "T-SQL",
  // Frontend
  "React", "Next.js", "Vue", "Nuxt", "Angular", "Svelte", "SvelteKit", "Solid.js", "Remix",
  "Astro", "Gatsby", "Redux", "MobX", "Zustand", "Recoil", "Jotai", "TanStack Query",
  "React Query", "HTML", "HTML5", "CSS", "CSS3", "SASS", "SCSS", "LESS", "Tailwind CSS",
  "Bootstrap", "Material UI", "MUI", "Chakra UI", "shadcn/ui", "Ant Design", "Styled Components",
  "Emotion", "Framer Motion", "Three.js", "D3.js", "WebGL", "PWA",
  // Backend
  "Node.js", "Express", "Fastify", "NestJS", "Koa", "Hapi", "Deno", "Bun",
  "Django", "Flask", "FastAPI", "Tornado", "Pyramid", "Spring", "Spring Boot", "Micronaut",
  "Quarkus", "Ruby on Rails", "Sinatra", "Laravel", "Symfony", "CodeIgniter", "ASP.NET",
  ".NET Core", ".NET", "Gin", "Echo", "Fiber", "Actix", "Rocket", "Phoenix", "Ktor",
  "GraphQL", "REST", "REST API", "gRPC", "WebSocket", "tRPC", "OpenAPI", "Swagger", "SOAP",
  // Databases
  "PostgreSQL", "MySQL", "MariaDB", "SQLite", "Oracle", "SQL Server", "MongoDB", "Redis",
  "Cassandra", "DynamoDB", "Firestore", "Firebase", "Supabase", "CockroachDB", "Neo4j",
  "Elasticsearch", "OpenSearch", "Snowflake", "BigQuery", "Redshift", "ClickHouse", "InfluxDB",
  "TimescaleDB", "Couchbase", "RethinkDB", "ArangoDB", "Prisma", "TypeORM", "Sequelize",
  "Drizzle", "Knex", "SQLAlchemy", "Hibernate", "Mongoose", "Dapper",
  // Cloud
  "AWS", "Amazon Web Services", "EC2", "S3", "Lambda", "RDS", "DynamoDB", "CloudFront",
  "CloudFormation", "SQS", "SNS", "EKS", "ECS", "Fargate", "IAM", "API Gateway",
  "Azure", "Azure Functions", "Azure DevOps", "AKS", "Cosmos DB",
  "GCP", "Google Cloud", "Google Cloud Platform", "Cloud Run", "Cloud Functions", "GKE",
  "Cloudflare", "Cloudflare Workers", "Vercel", "Netlify", "Heroku", "DigitalOcean",
  "Linode", "Render", "Fly.io", "Railway",
  // DevOps
  "Docker", "Kubernetes", "Helm", "Terraform", "Pulumi", "Ansible", "Chef", "Puppet",
  "Jenkins", "GitLab CI", "GitHub Actions", "CircleCI", "Travis CI", "Bamboo", "TeamCity",
  "ArgoCD", "Flux", "Prometheus", "Grafana", "Datadog", "New Relic", "Splunk", "ELK",
  "Logstash", "Kibana", "Fluentd", "Nginx", "Apache", "HAProxy", "Traefik", "Istio",
  "Consul", "Vault", "Nomad", "Packer", "Vagrant", "CI/CD",
  // Data / ML / AI
  "Machine Learning", "Deep Learning", "NLP", "Computer Vision", "Reinforcement Learning",
  "TensorFlow", "PyTorch", "Keras", "JAX", "scikit-learn", "XGBoost", "LightGBM", "CatBoost",
  "pandas", "NumPy", "SciPy", "Matplotlib", "Seaborn", "Plotly", "Jupyter",
  "Hugging Face", "Transformers", "LangChain", "LlamaIndex", "OpenAI", "GPT-4", "Claude",
  "Gemini", "Llama", "Mistral", "RAG", "Vector Database", "Pinecone", "Weaviate", "Chroma",
  "Qdrant", "Milvus", "Sentence Transformers", "Embeddings", "Fine-tuning", "LLM", "MLOps",
  "Apache Spark", "PySpark", "Hadoop", "Airflow", "Kafka", "RabbitMQ", "Flink", "Beam",
  "dbt", "Databricks", "MLflow", "Kubeflow",
  // Mobile
  "React Native", "Flutter", "Expo", "Ionic", "Xamarin", "SwiftUI", "Jetpack Compose",
  "Android", "iOS",
  // Testing
  "Jest", "Vitest", "Mocha", "Chai", "Jasmine", "Cypress", "Playwright", "Puppeteer",
  "Selenium", "Testing Library", "Enzyme", "JUnit", "TestNG", "PyTest", "unittest",
  "Postman", "Insomnia", "TDD", "BDD",
  // Security
  "OAuth", "OAuth 2.0", "OIDC", "JWT", "SAML", "SSO", "OWASP", "Penetration Testing",
  "Cryptography", "TLS", "SSL", "Encryption", "Zero Trust", "SIEM", "IAM", "RBAC",
  "Cybersecurity", "Vulnerability Assessment",
  // Tools / Practices
  "Git", "GitHub", "GitLab", "Bitbucket", "Jira", "Confluence", "Notion", "Slack",
  "Linear", "Asana", "Trello", "Figma", "Sketch", "Adobe XD", "Photoshop",
  "Agile", "Scrum", "Kanban", "SAFe", "Waterfall", "Microservices", "Monolith",
  "Event-Driven Architecture", "Domain-Driven Design", "DDD", "CQRS", "Serverless",
  "SOLID", "Design Patterns", "System Design", "Distributed Systems",
  // Soft skills
  "Leadership", "Communication", "Teamwork", "Problem Solving", "Critical Thinking",
  "Time Management", "Adaptability", "Collaboration", "Mentoring", "Public Speaking",
  "Project Management", "Stakeholder Management",
];

// Common English stopwords for lightweight keyword extraction.
export const STOPWORDS = new Set<string>([
  "a","an","the","and","or","but","if","then","else","when","at","by","for","with","about",
  "against","between","into","through","during","before","after","above","below","to","from",
  "up","down","in","out","on","off","over","under","again","further","is","are","was","were",
  "be","been","being","have","has","had","having","do","does","did","doing","of","as","this",
  "that","these","those","i","you","he","she","it","we","they","them","their","our","your",
  "will","would","should","could","can","may","might","must","not","no","nor","so","than",
  "too","very","just","also","any","some","such","own","same","other","each","few","more",
  "most","only","which","who","whom","what","where","why","how","us","its","his","her",
  "will","shall","etc","ie","eg","using","use","used","across","within","including","include",
  "included","strong","good","excellent","required","preferred","plus","years","year","work",
  "role","team","teams","company","business","product","products","service","services",
]);
