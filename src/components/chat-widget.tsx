"use client";
import Script from "next/script";
import { useEffect, useState } from "react";

type Widget = HTMLElement & {
  showPrompt: boolean;
  enableRevisitMessage: boolean;
};

export default function ChatWidget() {
  const [load, setLoad] = useState(false);
  const [assistantReady, setAssistantReady] = useState(false);
  useEffect(() => {
    const mobile = matchMedia("(max-width: 767px)");
    let cancelled = false;
    let widget: Widget | null = null;
    const prompts = new MutationObserver(() => configure());
    const configure = () => {
      widget = document.querySelector<Widget>("chat-widget");
      if (!widget || !mobile.matches) return;
      if (widget.getAttribute("show-prompt") !== "false")
        widget.setAttribute("show-prompt", "false");
      if (widget.getAttribute("enable-revisit-message") !== "false")
        widget.setAttribute("enable-revisit-message", "false");
      widget.showPrompt = false;
      widget.enableRevisitMessage = false;
    };
    const sync = () => {
      if (!document.querySelector(".preloader")) setLoad(true);
      const found = document.querySelector<Widget>("chat-widget");
      if (found && found !== widget) {
        prompts.disconnect();
        configure();
        prompts.observe(found, {
          attributes: true,
          attributeFilter: ["show-prompt", "enable-revisit-message"],
        });
        customElements.whenDefined("chat-widget").then(() => {
          if (!cancelled) configure();
        });
      }
    };
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true });
    mobile.addEventListener("change", configure);
    sync();
    return () => {
      cancelled = true;
      observer.disconnect();
      prompts.disconnect();
      mobile.removeEventListener("change", configure);
    };
  }, []);
  return load ? (
    <>
      <Script
        src="/assistant/ps-video-launcher.js"
        strategy="lazyOnload"
        onReady={() => setAssistantReady(true)}
      />
      {assistantReady && (
        <Script
          id="ghl-chat-widget"
          src="https://widgets.leadconnectorhq.com/loader.js"
          data-resources-url="https://widgets.leadconnectorhq.com/chat-widget/loader.js"
          data-widget-id="6b105538e43c0b56bb560e93"
          strategy="lazyOnload"
        />
      )}
    </>
  ) : null;
}
