# RPA bots (assignment 3B)

Three UiPath bots work in Camunda Tasklist like an employee would. They open the browser, read a table and fill in forms. They do not use the REST API.

| Bot | Purpose | Reads | Writes |
|---|---|---|---|
| `Bot1_StartProcessInstances` | Starts 10 instances of "Auftrag und Bestellung" | `data/Materialanfragen.xlsx` | start form in Tasklist |
| `Bot3_CreditLimit` | Does the task "Kreditlimit aus Finanztabelle lesen" | `data/Finanztabelle.xlsx` | field "Kreditlimit" in Tasklist |
| `Bot2_OrderJournal` | Does the task "Auftrag ins Auftragsjournal eintragen" | task form in Tasklist | `data/Auftragsjournal.xlsx` |

In the process, bot 3 runs before bot 2.

## Files

| Path | Content |
|---|---|
| `WetterWerk_RPA.uis` | the complete solution, import this file into UiPath |
| `WetterWerk_RPA/` | the same solution unpacked, to read the workflows (`Main.xaml`) |
| `data/` | the three Excel files |

If you change a bot, export the solution again and replace both.

## Requirements

- Camunda 7 Run 7.23 on `http://localhost:8080` with the current processes deployed (see the main `README.md`)
- UiPath Studio Web, UiPath Assistant on the same computer, Google Chrome with the UiPath extension
- Tested on macOS and Windows 11

## Set up

1. Import `WetterWerk_RPA.uis` in UiPath Studio Web.
2. Choose "Local" as the place to run.
3. Set these arguments in each bot. **The default of `in_DataFolder` is a path on Danial's Mac, so change it on any other computer.**

| Argument | Value |
|---|---|
| `in_DataFolder` | full path of `rpa/data/`, with the slash at the end |
| `in_Username`, `in_Password` | `demo` / `demo` (local test login) |

## Run

| Step | Who | What |
|---|---|---|
| 1 | Bot 1 | starts 10 orders |
| 2 | Sales, by hand | "Angebot prüfen und freigeben" |
| 3 | E-mail worker | sends the offers |
| 4 | Sales, by hand | "Antwort des Kunden erfassen" |
| 5 | Bot 3 | enters the credit limits |
| 6 | Accounting, by hand | "Sonderfreigabe" for orders above the limit |
| 7 | E-mail worker | sends the confirmations |
| 8 | Bot 2 | writes the order journal |

The addresses in `Materialanfragen.xlsx` end in `.example` and cannot receive mail. See "E-mail worker" in the main `README.md`.

Close the Excel files and do not click in Chrome while a bot is running.

## How the bots work

All three open a new Tasklist tab and log in if the login page is shown.

- **Bot 1** goes through the table row by row: "Start process", choose the process, fill in seven fields, "Start". It then checks that the form has closed. If Camunda rejects the values, the bot stops with an error.
- **Bot 3** opens the next credit limit task, claims it, reads the customer number, looks up the limit, enters it and completes the task. It repeats this until no task is left (at most 50 per run).
- **Bot 2** opens the next journal task, claims it, reads six fields, saves the row in the Excel file and then completes the task, also at most 50 per run. It skips the row if the order number is already in the journal. If Camunda rejects the task, the bot stops. The row is saved and the task stays open for the next run.

## Test on 23 December 2026

| Test | Result |
|---|---|
| Bot 1 with 10 orders | 10 of 10 started, values match the table |
| Bot 3 with 10 orders | 10 of 10 limits entered, 1 order above the limit went to special approval |
| Bot 2 with 10 orders | 10 rows, 10 different order numbers, no empty fields |
| Bot 1 with quantity 20,000 (maximum 10,001) | stops with an error, no instance started |
| Bot 3 with a customer missing in the table | limit 0, order goes to special approval |
| Bot 2 with a task that Camunda rejects | row saved, bot stops, no second row in the next run |

Steps 2 to 4, 6 and 7 were done by script in this test. No e-mail was sent. After the run, all bots were set to open a new tab and bot 1 got its start check. Bots 1 and 3 were then tested again with one order each. Bot 2 was changed to save each row at once and tested again with three orders.

**Second computer:** Kevin Kruschel ran the bots on Windows 11 on 23 December 2026 and reported that they behaved as expected.

## Known limits

- Bots 2 and 3 end with "Fertig" even if they stopped at an error. Compare the number in the log with the open tasks in Tasklist.
- Bot 2 appends rows. Empty the journal below the header before a new demo.
- A customer missing in `Finanztabelle.xlsx` gets the limit 0, without a separate note for accounting.
- The bots leave their Tasklist tabs open.
- The bots find buttons by their text. If a task is renamed, the bot must be changed too.
