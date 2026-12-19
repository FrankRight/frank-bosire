import { callLink, contact, mailLink, whatsappLink } from "../content";
import { CopyEmail } from "./CopyEmail";
import { NewTab } from "./NewTab";

const HELLO = "Hi Frank, I’ve just seen your website.";

/** Stays in view during the ride, so nobody has to reach the last stop to get in touch. */
export function MessageMe() {
  return (
    <div className="message">
      <button type="button" className="button" popoverTarget="message-menu">
        Message me
      </button>
      <div id="message-menu" className="message-menu" popover="auto">
        <NewTab href={whatsappLink(HELLO)}>WhatsApp</NewTab>
        <a href={mailLink(HELLO)}>Email</a>
        <a href={callLink}>Call {contact.phone}</a>
        <CopyEmail label="Copy my email address" />
      </div>
    </div>
  );
}
