# View: infrastructure

**Question answered**: where does the component run, what does it need at run time, and how do requests reach it?

## Evidence to read

- Infrastructure as code: Terraform, CloudFormation, Pulumi, Bicep.
- Deployment descriptors: Kubernetes manifests, Helm charts and values, Kustomize overlays, `docker-compose` files, Dockerfiles.
- CI/CD pipelines: build, image push, deployment targets and environments.
- Environment configuration: per-environment values, feature flags, managed service names.

## What to draw

- Runtime units: containers, pods, functions, jobs, scheduled tasks.
- Boundaries as nested groups: environment, cloud account or project, network, cluster, namespace.
- Entry path from left to right: clients, DNS or gateway, load balancer or ingress, runtime units.
- Managed services the units use: databases, queues, caches, buckets, secret stores (teal for storage, green for external services).
- Values that differ per environment, labeled with the environment they come from (for example "replicas: 3 (prod values)").

## What to leave out

- Secret values, account ids, IP addresses and internal hostnames: show the kind of resource, not the identifier.
- Sizing, replicas or regions that the code does not set: mark them unknown, never guess.
- Business logic (functional view) and internal code structure (software architecture view).

## Template

`templates/infrastructure-template.svg`
