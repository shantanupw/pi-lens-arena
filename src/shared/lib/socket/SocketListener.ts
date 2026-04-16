import { EmitContext } from "../constants/socketEnum";
import { pubSub } from "../pubsub";

// Event types that need custom logging
const LOGGED_EVENTS: Partial<Record<EmitContext, string>> = {
  [EmitContext.WHITEBOARD]: "Paper message",
  [EmitContext.CHAT]: "Chat message",
  [EmitContext.ONSTAGE]: "onstage",
  [EmitContext.HANDRAISE]: "handraise",
  [EmitContext.USER_SESSION]: "user_session (studentList)",
  [EmitContext.USER_CONFIG]: "permission update",
  [EmitContext.META]: "meta",
  [EmitContext.ERROR]: "error",
  [EmitContext.EMOJI]: "emoji",
  [EmitContext.ANIMATION]: "animation socket",
  [EmitContext.BADGE]: "badge socket",
};

class SocketListener {
  route(context: EmitContext, message: any) {
    // Publish all events to PubSub
    pubSub.publish(context, message);

    // Log specific events if needed
    const logMessage = LOGGED_EVENTS[context];
    if (logMessage) {
      console.log(`${logMessage}:`, message);
    }
  }
}

const socketListener = new SocketListener();

export { socketListener };
