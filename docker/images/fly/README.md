# Fly.io image

Builds n8n from this checkout and runs it on [Fly.io](https://fly.io). The release images
in `docker/images/n8n` need a bundle that CI builds on the host, so Fly.io cannot build
them from a clean checkout.

`fly.toml` in the repository root uses this image. To use another app, change `app`,
`N8N_EDITOR_BASE_URL`, and `WEBHOOK_URL` in it. Then deploy:

```sh
fly deploy
```

If the Fly.io GitHub integration is on, a push to the deployment branch does the same.

## Details

- **Memory:** an idle instance uses approximately 900 MB. The machine has 2 GB.
- **Data:** the SQLite database and the encryption key are on the `n8n_data` volume, at
  `/data`. A volume attaches to one machine, so keep one machine.
- **Stop when idle:** Fly.io stops the machine when it gets no requests, and starts it on the
  next request. Schedule triggers do not run while the machine is stopped. To keep it
  on, set `min_machines_running = 1` and `auto_stop_machines = 'off'`.
- **Kafka nodes:** the image does not contain the native Kafka module, so they do not work.

## First start

The first person who opens a new instance creates the owner account. Do this immediately
after the first deployment, because the URL is public.
