import React, { useEffect, useState } from "react";
import ForgeReconciler, { Text, Button, Stack, Strong, Spinner, SectionMessage } from "@forge/react";
import { invoke } from "@forge/bridge";

const FixAction = () => {
  const [r, setR] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { invoke("getReadiness").then(setR).catch(e => setMsg({ kind: "error", text: String(e) })); }, []);

  const run = async (fn, label) => {
    setBusy(true); setMsg(null);
    try {
      const out = await invoke(fn);
      setMsg(out.ok
        ? { kind: "success", text: `${label} done.` }
        : { kind: "error", text: out.error || `${label} failed.` });
      if (out.ok) invoke("getReadiness").then(setR);
    } catch (e) {
      setMsg({ kind: "error", text: String(e) });
    } finally { setBusy(false); }
  };

  if (!r) return <Spinner label="Checking issue readiness" />;
  const failed = r.findings.filter(f => !f.ok);

  return (
    <Stack space="space.200">
      <Strong>Readiness {r.score}/100</Strong>
      {failed.length === 0
        ? <Text>Nothing missing. This issue can be picked up.</Text>
        : <Text>{failed.length} of {r.findings.length} checks failing: {failed.map(f => f.label).join(", ")}.</Text>}
      {msg && <SectionMessage appearance={msg.kind}>{<Text>{msg.text}</Text>}</SectionMessage>}
      {failed.length > 0 && (
        <Stack space="space.100">
          <Button onClick={() => run("postChecklist", "Posting the checklist")} isDisabled={busy}>
            Post the checklist as a comment
          </Button>
          <Button onClick={() => run("applyTemplate", "Adding the missing sections")} isDisabled={busy}>
            Add the missing sections to the description
          </Button>
        </Stack>
      )}
    </Stack>
  );
};

ForgeReconciler.render(<React.StrictMode><FixAction /></React.StrictMode>);
