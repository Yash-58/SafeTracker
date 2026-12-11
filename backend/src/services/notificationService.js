const Notification = require('../models/Notification');

let ioInstance = null;

function setSocketServer(io) {
  ioInstance = io;
}

function getSocketServer() {
  return ioInstance;
}

async function sendAlertNotifications({
  recipient,
  person,
  report = null,
  emergencyCase = null,
  eventId = null,
  message,
  eventName = 'alert:new',
  payload = {},
}) {
  const recipientId = recipient._id || recipient;
  const personId = person._id || person;
  const reportId = report ? report._id : null;

  let socketStatus = 'SKIPPED';
  if (ioInstance) {
    ioInstance.to(`guardian:${String(recipientId)}`).emit(eventName, {
      personId: String(personId),
      report,
      emergencyCase,
      message,
      timestamp: new Date().toISOString(),
      ...payload,
    });
    if (eventId) {
      ioInstance.to(`event:${String(eventId)}`).emit(eventName, {
        personId: String(personId),
        report,
        emergencyCase,
        message,
        timestamp: new Date().toISOString(),
        ...payload,
      });
    }
    socketStatus = 'SENT';
  }

  const records = [
    { recipientId, personId, reportId, channel: 'SOCKET', message, deliveryStatus: socketStatus },
  ];
  await Notification.insertMany(records);
  return records;
}

module.exports = { setSocketServer, getSocketServer, sendAlertNotifications };
