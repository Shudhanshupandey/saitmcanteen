"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateOrderId = generateOrderId;
exports.generatePaymentId = generatePaymentId;
exports.formatPrice = formatPrice;
exports.formatTime = formatTime;
exports.calculateEstimatedReadyTime = calculateEstimatedReadyTime;
exports.formatDateTime = formatDateTime;
exports.validatePhone = validatePhone;
exports.validateRollNumber = validateRollNumber;
function generateOrderId() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 7);
    return `ORD-${timestamp}-${random}`.toUpperCase();
}
function generatePaymentId() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 7);
    return `PAY-${timestamp}-${random}`.toUpperCase();
}
function formatPrice(price) {
    return `₹${price.toFixed(2)}`;
}
function formatTime(minutes) {
    if (minutes < 60) {
        return `${minutes} min`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}
function calculateEstimatedReadyTime(items) {
    const maxPrepTime = Math.max(...items.map(item => item.prepTime), 0);
    const now = new Date();
    return new Date(now.getTime() + maxPrepTime * 60 * 1000);
}
function formatDateTime(date) {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: 'short',
    });
}
function validatePhone(phone) {
    const phoneRegex = /^[6-9]\d{9}$/;
    return phoneRegex.test(phone);
}
function validateRollNumber(rollNumber) {
    // Basic validation - at least 4 characters
    return rollNumber.length >= 4;
}
