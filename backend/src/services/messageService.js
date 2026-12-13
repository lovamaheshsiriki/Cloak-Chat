const Message = require("../models/Message");


const createMessage = async ({
    roomCode,
    senderId,
    type = "text",
    content,
    media,
}) => {

    const message = await Message.create({
        roomCode: roomCode.toUpperCase(),
        senderId,
        type,
        content: content.trim(),
        ...(media ? { media } : {}),
    });

    return message;
};


const getRoomMessages = async (
    roomCode,
    limit = 50
) => {

    const messages = await Message.find({
        roomCode: roomCode.toUpperCase(),
    })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

    return messages.reverse();
};


const toMessagePayload = (message) => ({
    _id: message._id,
    roomCode: message.roomCode,
    senderId: message.senderId,
    type: message.type,
    content: message.content,
    ...(message.media ? { media: message.media.toObject?.() || message.media } : {}),
    createdAt: message.createdAt,
});


/*
Mark a message as delivered to a user.
*/
const markMessageDelivered = async (
    messageId,
    userId,
    roomCode
) => {

    return Message.findOneAndUpdate(
        { _id: messageId, roomCode: roomCode.toUpperCase() },
        {
            $addToSet: {
                deliveredTo: userId,
            },
        },
        {
            returnDocument: "after",
        }
    );
};


/*
Mark a message as read by a user.
*/
const markMessageRead = async (
    messageId,
    userId,
    roomCode
) => {

    return Message.findOneAndUpdate(
        { _id: messageId, roomCode: roomCode.toUpperCase() },
        {
            $addToSet: {
                readBy: userId,
            },
        },
        {
            returnDocument: "after",
        }
    );
};


module.exports = {
    createMessage,
    getRoomMessages,
    markMessageDelivered,
    markMessageRead,
    toMessagePayload,
};