import { useEffect } from "react";
import { useBlocker } from "react-router";

/** Save కాని మార్పులు ఉంటే: app లో వేరే page కి వెళ్ళినా, tab మూసినా అడగాలి */
export function useLeaveGuard(unsafe: boolean) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      unsafe && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (window.confirm("You have unsaved changes. Leave this page anyway?")) blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  useEffect(() => {
    if (!unsafe) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [unsafe]);
}
