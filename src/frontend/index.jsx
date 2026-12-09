import React, { useEffect, useState } from "react";
import ForgeReconciler, { Text, Stack, Lozenge, Strong, Inline } from "@forge/react";
import { invoke } from "@forge/bridge";

const App = () => {
  const [r, setR] = useState(null);
  useEffect(() => { invoke("getReadiness").then(setR); }, []);
  if (!r) return <Text>Checking issue readiness...</Text>;
  return (
    <Stack space="space.100">
      <Inline space="space.100">
        <Strong>Readiness {r.score}/100</Strong>
        <Lozenge appearance={r.ready ? "success" : "removed"}>{r.ready ? "Ready" : "Needs work"}</Lozenge>
      </Inline>
      {r.findings.map(f => (
        <Text key={f.id}>{f.ok ? "OK  " : "FIX "}{f.label}{f.ok ? "" : ": " + f.hint}</Text>
      ))}
    </Stack>
  );
};
ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
