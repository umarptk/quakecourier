# QuakeCourier · Earthquake Information Dissemination System

[Bahasa Indonesia](README.id.md) · **English** · [**Launch interactive demo**](https://umarptk.github.io/quakecourier/) · [Tests](test.js)

What happens when a second earthquake arrives while an operator is confirming the first bulletin? Explore how QuakeCourier keeps the map, message and recipients together, even when a delivery receipt goes missing.

![Simulated receiver with fictional terrain and three destination states](preview.png)

## Run locally

Download or clone this repository and open `index.html` in a modern browser. Keep the files together. No installation, account or network access is needed. GitHub's file view shows the source. Switch between **EN** and **ID** without losing progress. Reload to clear both simulations.

## Try three failure scenarios

| Scenario | Steps | Expected result |
| --- | --- | --- |
| Concurrent events | Select **Preview A + B**, then **Simulate event** and **Confirm simulation**. | SIM-005 stays selected. SIM-006 still has a visual alarm. **Stop all alarms** leaves its delivery status unsent. |
| Lost acknowledgement (ACK) | Reset. Enable **Simulate a lost receipt**, preview A + B and confirm. Select **Simulate late ACK**. | A moves from Review to Verified without another send. B stays verified. Only C remains eligible. |
| Temporary QC failure | In **QC lab**, run two batches, advance 30 seconds and run again. | Job 1 runs with job 8. Job 7 waits for its retry while the others finish. The queue clears after its second attempt. |

## System design

```mermaid
flowchart LR
  A[Listener] --> B[Map + bulletin]
  A --> Q[QC queue]
  B --> R[Receiver]
  R -. Transfer ACK .-> B
  R --> P[Operator review]
  P --> D[Delivery worker]
  D --> G[Group]
  G -. Receipt .-> V[Per-target state]
  V --> R
```

The original system combines Python, Qt, SQLite, GMT, Selenium and Linux services managed by systemd. The diagram abstracts one delivery path. The browser demo uses JavaScript and Canvas to illustrate decisions at the receiver and in an independent quality control (QC) queue.

- **Identity and timing.** New arrivals update the ten most recent entries. Review pins an event and a set of eligible destinations. Confirmation checks both again. This adds one explicit step and protects the operator's work during a burst.
- **Delivery evidence.** A transfer ACK confirms arrival at the receiver. Group delivery requires separate evidence per destination. Missing evidence blocks automatic resend, trading some speed for a lower risk of duplication.
- **Fairness and recovery.** Reserving one of four slots for the oldest eligible job bounds the capacity available to new arrivals. Retry delays let other jobs proceed. A clear queue is only one prerequisite for rollback.

## Evidence and limits

Run `node --test test.js` with Node.js 22 or newer to exercise the model. No packages are required. [model.js](model.js) contains the state transitions, [app.js](app.js) the bilingual interface and [terrain.js](terrain.js) the generated relief.

Earlier separate offline exercises scheduled 608 synthetic events in 152 batches. A second readiness check caught work arriving during rollback preparation. A recovery exercise preserved 20 revisions across 10 events. The eight-job demo illustrates the policy. Its tests do not reproduce those larger exercises or measure live performance.

Everything here is fictional, including locations, groups, times and bulletin text. Alerts are visual only. State lasts for one tab session in memory. There is no live feed, messaging, website publishing or persistent storage. Operational code, official maps, credentials, identifiers, logs and databases are excluded. This is an educational portfolio project and cannot issue earthquake warnings.
