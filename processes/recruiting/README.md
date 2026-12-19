# recruiting

Process "Recruiting".

## Deploy

Deploy `recruiting.bpmn`, then start "Recruiting" in Tasklist. Both rejections are sent by e-mail.

## E-mails

The mail tasks are external tasks with the topic `sendEmail`. A mail worker must run, otherwise the process waits at that step. Use the e-mail worker from the course material (`emailWorker.js`); its file is not part of this repository because it contains a password. The HTW mail server accepts only HTW addresses as recipients.
