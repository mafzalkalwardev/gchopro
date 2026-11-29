# GChoPro

<p>
  <img src="docs/readme/mark.png" alt="GChoPro mark: three pale bars and a signal dot on an ink square" width="96" />
</p>

GChoPro is a secure SMS desk for Android phones the operator owns. Each phone runs the gateway app and keeps its own SIM cards. The admin console pairs those phones, watches every SIM, and binds **one SIM to one user**. That user signs in to the portal and sends and receives only on the assigned SIM. A worker paces the outbound queue. The phone delivers the message through the carrier and reports what happened.

The mark is the product icon. The square is ink `#1C1915` with a signal border `#C46B1A`. Three paper bars `#F4F0E6` stand for a message. The signal dot is the live SIM.

Pacing and limits keep each SIM within carrier fair-use policies and protect deliverability. They are not a mechanism to disguise traffic or evade carrier controls.

The product specification is [GChoPro-PRD.md](GChoPro-PRD.md). [PRD.md](PRD.md) is only the launch index. If they disagree, GChoPro-PRD.md wins.

## The working software

Four parts run together:

| Part          | Where         | What it does                                                                                                                                 |
| ------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin console | `apps/admin`  | Pairs phones, reads SIM health, creates users, assigns one SIM each, and keeps policies, subscriptions, opt-outs, alerts, and the audit log. |
| User portal   | `apps/portal` | The inbox. Also hosts the device API. A separate gateway hostname exposes only `/api/devices/*`.                                             |
| Worker        | `apps/worker` | One queue per SIM. It applies the gates, hands a message to the phone, and rolls up health, expiry, alerts, and stats.                       |
| Gateway app   | `android/`    | The phone app. It reports its SIM slots, polls for work, sends with `SmsManager`, and posts the result back.                                 |

The desk is English and 中文. Light and dark follow the same ink, paper, and signal colors. Web push stays off. A new message can play a sound or raise a notification in the open tab.

Screens below are the local desk, signed in, in English and light mode.

## How a message moves

```mermaid
flowchart LR
  compose["User writes a message"] --> gates["Worker checks the gates"]
  gates --> phone["The assigned phone sends it"]
  phone --> report["The phone reports sent, delivered, or failed"]
  report --> thread["The thread updates"]
  reply["A reply arrives on that SIM"] --> thread
```

The gates run in order: kill switch, the user and the subscription, opt-out, content rules, caps, the pacing gap, the phone being online, and translation when that user has it turned on. A message that fails those checks is held or blocked on the **same SIM**. It is not moved to another SIM.

A message moves through `scheduled`, `queued`, `dispatched`, `sent`, and `delivered`. It can also land on `held`, `blocked`, `failed`, or `cancelled`. The thread shows the direction and the status, and it refreshes while a message is still in flight.

## Workflows

### Sign in and write

The inbox is the home screen. Search, tags, and the Open, Unread, Failed, and Archived filters sit on the list. New message takes a number and the text. Send is a real form post, so it works even before the page script loads. Template and schedule opens the shared templates and a send time.

![Inbox with the composer and one open thread](docs/readme/inbox.png)

### One conversation

Opening a row shows that number only. Outbound text sits on the right with its status. Save contact records the number with a consent source. Archive and tag stay on the thread. The footer states the rule: messages go to people who consented or already have a relationship with the sender, and a recipient can reply STOP or 退订.

![A delivered outbound message in its thread](docs/readme/thread.png)

### Contacts and consent

A contact needs a name, a number, and where the consent came from: existing customer, verbal, written, web form, imported with consent, or other. A CSV import is on the same page. A number that has opted out turns compose off.

![The contact form with consent source](docs/readme/contacts.png)

### Several recipients

A group is a named set of members. To message several numbers at once, open the inbox, choose New, and press Enter after each number. The worker creates one message per recipient on that user's SIM, in order. Opted-out numbers are counted as blocked and are not sent. Cancelling the group cancels the messages that have not been dispatched yet.

![Naming a group](docs/readme/groups.png)

### Send later

Choosing a time in the composer stores the message as scheduled. This page lists those messages until they are due. The worker then moves them onto the same SIM queue, and the same gates apply.

![The scheduled list](docs/readme/scheduled.png)

### Templates

Templates and quick replies can be shared. Variables are `{name}`, `{first_name}`, `{date}`, and `{custom1}` through `{custom3}`. The page counts segments for GSM-7 and UCS-2, including Chinese text. A missing variable is rejected. The body limit is 10 segments.

![Shared templates and the segment count](docs/readme/templates.png)

### Usage

The user sees the subscription status, when it ends, and the caps for this minute, this hour, today, and segments today. The counters move when a message is dispatched.

![Usage against the subscription caps](docs/readme/usage.png)

### Language, theme, and the account

Settings holds templates, usage, notices, and the password change when the admin allows it. English and 中文, and light and dark, are saved on the account. Notices stay inside the product.

![Language, theme, and notification settings](docs/readme/settings.png)

### Admin

An administrator signs in with a password and an authenticator code. The admin site answers only from allowlisted addresses. After sign-in the console is the bench for the whole fleet:

- Pair a gateway phone with a one-time code. The phone then heartbeats and reports each SIM slot.
- Read carrier, slot, and health for every SIM. A suspected suspension pauses that SIM and alerts the admin. Turning it back on is a manual re-test.
- Create a user and assign one free SIM. Resetting a password revokes that user's sessions.
- Subscriptions run by day, week, month, or year, and can be paused or disabled. Payments are written down by hand. There is no card checkout.
- Policies set the gap, jitter, and the per-minute, per-hour, and per-day caps.
- Opt-outs, alerts, analytics, and the audit log live on the same desk.
- The kill switch stops new dispatch. A message already on a phone cannot be pulled back.

![Admin sign-in](docs/readme/admin-sign-in.png)

### The phone

The gateway app is sideloaded. It is not a Play Store app, and it does not become the phone's default SMS app. After pairing, it reports its SIM slots, polls the gateway for work, sends on the slot the server named, and posts sent, delivered, or failed. Inbound texts on that SIM are mirrored back to the user's thread.

On the desk, a USB or wireless debugging tunnel can point the phone at the machine running the portal. A phone that is away from the desk uses the public gateway hostname below. The release app requires HTTPS.

## Live

- Portal: https://gchopro.induswebagency.com
- Admin: https://gchopro-admin.induswebagency.com
- Gateway: https://gchopro-gw.induswebagency.com

## Run

Node.js 22 and pnpm 10. Copy `.env.example` to `.env` and fill it with `pnpm gen:secrets`. Never commit `.env`.

```bash
pnpm install
pnpm dev
```

`pnpm dev` starts the portal, the admin console, and the worker. Postgres and Redis come from Docker Compose when Docker is available:

```bash
docker compose -f infra/docker-compose.yml --env-file .env up -d
```

Production setup, backups, and the host checklist are in [docs/RUNBOOK.md](docs/RUNBOOK.md). Security rules are in [SECURITY.md](SECURITY.md). Architecture is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Test

```bash
pnpm lint
pnpm typecheck
pnpm test
```

Playwright, Compose migrate, and the Android build run in GitHub Actions.

## License

[MIT](LICENSE.md)
