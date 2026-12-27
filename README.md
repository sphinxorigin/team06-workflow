# Team 06 · WetterWerk Baustoff-Logistik GmbH

Workflow project for the module "Modellierung von Anwendungssystemen" (HTW Berlin, winter term 2026/27).
This repository holds the executable BPMN processes, forms, scripts and RPA bots for assignment 3 (implementation).

| Person | Role | Processes |
|---|---|---|
| Danial Heidari | Project coordination | Order, Recruiting, JavaScript tasks, RPA bots |
| Kevin Kruschel | Quality assurance | Value creation, testing of the RPA bots |
| Felix Härle | Documentation and media | Service and complaint |

## Requirements

All three of us use the same versions. Otherwise a model may run on one machine and fail on another.

| Tool | Version | Check |
|---|---|---|
| Java (JDK) | 17 to 21 (22 or newer breaks the JavaScript tasks) | `java -version` |
| Camunda 7 Run | 7.23 | Cockpit at `http://localhost:8080` |
| Camunda Modeler | 5.x | Help → About |
| UiPath Studio Web and Assistant, Google Chrome with the UiPath extension | Community | see `rpa/README.md` |

## Start Camunda

1. Open the unpacked folder `camunda-bpm-run-7.23.x`.
2. Start it:
   - macOS and Linux: `./start.sh`
   - Windows: `start.bat`
3. Open `http://localhost:8080` in the browser and log in with `demo` / `demo`.
4. To stop it, press `Ctrl + C` in the terminal.

## Deploy a model

1. Open the `.bpmn` file in Camunda Modeler.
2. Click the rocket icon at the bottom left.
3. Endpoint: `http://localhost:8080/engine-rest`, authentication: none.
4. Click "Deploy". The process then shows up in Cockpit under "Processes".

To deploy all processes in one step, use the `curl` command in `docs/Entwicklerdokumentation.md`. If you deploy them one by one, deploy `credit-check.bpmn` before `order.bpmn`.

## E-mail worker

The mail steps are external tasks with the topic `sendEmail`. Without a worker the process waits at that step. The worker from the course material (`emailWorker.js`) is not in this repository because it contains a password. The HTW mail server accepts only HTW addresses as recipients.

To continue without a worker, read the waiting mail and complete it by hand. The first command returns the task `id` and the variables `subject` and `mailText`:

```bash
curl -s -H "Content-Type: application/json" -d '{"workerId":"manual","maxTasks":10,"topics":[{"topicName":"sendEmail","lockDuration":60000}]}' http://localhost:8080/engine-rest/external-task/fetchAndLock
```

Replace `TASK_ID`, then run:

```bash
curl -s -H "Content-Type: application/json" -d '{"workerId":"manual"}' http://localhost:8080/engine-rest/external-task/TASK_ID/complete
```

## Entering values

- Date fields in Tasklist: `DD/MM/YYYY`, for example `28/12/2026`.
- Amounts: `49,90` or `49.90`.
- Addresses need the postcode and town.

## Assignment parts

| Part | Where |
|---|---|
| 3A workflow implementation | `processes/`, `forms/`, `scripts/`, `docs/` |
| 3B RPA bots | `rpa/`, instructions in `rpa/README.md` |
| 3C partner test | still open, planned for January 2027 |

## Test your installation (5 minutes)

The test model `processes/00-test/test-rest-javascript.bpmn` checks that Camunda runs and that a JavaScript task can call a REST API.

1. Deploy the test model (see above).
2. Open Tasklist → "Start process" → "Test: REST call from JavaScript" → "Start".
3. Open the task "Check result" (click "Claim" if needed).
4. Expected: HTTP status `200`, a temperature for Potsdam, error message `none`.

If it shows `no result`, the field "Error message" tells you why, for example no internet connection.

## Folder structure

```
processes/
  00-test/              test model for the installation
  order/                Order with sub-process Credit check (Danial)
  value-creation/       Value creation with sub-process Plan delivery (Kevin)
  service-complaint/    Service and complaint (Felix)
  recruiting/           Recruiting (Danial)
forms/                  forms, one sub-folder per process
scripts/                longer JavaScript scripts, file name = task ID
rpa/                    UiPath projects of the three bots (Danial, tests: Kevin)
docs/                   developer documentation
```

## Conventions

- **Process IDs:** `Process_Order`, `Process_ValueCreation`, `Process_Complaint`, `Process_Recruiting`. No spaces, no special characters.
- **Process and task names:** in German. Task names: object + verb, for example "Ware kommissionieren", "Warengrenzwerte prüfen". IDs and variables stay in English.
- **Task IDs:** `Task_` + short name, for example `Task_CheckCredit`.
- **Variables:** camelCase in English, for example `customerNumber`, `deliveryDate`.
- **History:** every process gets a `historyTimeToLive` (for example 30 days), otherwise Camunda rejects the deployment.
- **REST calls:** always with a timeout (10 seconds) and `try/catch`, so a slow service cannot block the process.

## Online services

| Service | Purpose | Process |
|---|---|---|
| GitHub (raw file) | Price list and weather rules as JSON | Order, Value creation |
| OSRM | Route and travel time | Order, Value creation |
| Open-Meteo | Weather forecast and historical weather | Value creation, Complaint |
| Autobahn API | Traffic jams, roadworks, closures | Value creation |

The order, value creation and complaint processes also use Nominatim (address or postcode to coordinates). All services are free and need no API key.

## Working with Git

1. Before you start: `git pull`
2. Work in your own folders only. If you need to change someone else's model, talk to them first.
3. When you are done: `git add .`, `git commit -m "Order: add credit check sub-process"`, `git push`
4. Move finished work to "Completed" in Trello. Kevin reviews it in "Testing".

## Troubleshooting

| Problem | Solution |
|---|---|
| Port 8080 is in use | Stop the other program or change the port in `configuration/default.yml` |
| Deployment rejected: historyTimeToLive | In Modeler, select the process and set "History cleanup → Time to live" |
| Task not visible in Tasklist | Choose the filter "All Tasks" or claim the task |
| JavaScript task fails | Check the variable `error` in Cockpit and your internet connection |
