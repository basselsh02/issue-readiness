import React, { useEffect, useState } from "react";
import ForgeReconciler, { Text, Stack, Strong, Lozenge, Inline, Spinner, SectionMessage } from "@forge/react";
import { invoke } from "@forge/bridge";

const Ranking = () => {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    invoke("getRanking").then(r => (r && r.error ? setErr(r.error) : setRows(r.rows))).catch(e => setErr(String(e)));
  }, []);

  if (err) return <SectionMessage appearance="error"><Text>{err}</Text></SectionMessage>;
  if (!rows) return <Spinner label="Scoring issues in this project" />;
  if (rows.length === 0) return <Text>No issues in this project yet.</Text>;

  return (
    <Stack space="space.200">
      <Strong>Least ready issues in this project</Strong>
      <Text>Scored from the issues themselves, worst first. {rows.length} issues checked.</Text>
      {rows.map(r => (
        <Inline key={r.key} space="space.100">
          <Lozenge appearance={r.score < 50 ? "removed" : r.score < 100 ? "moved" : "success"}>{r.score}</Lozenge>
          <Text>{r.key} {r.summary}{r.topGap ? " - " + r.topGap : ""}</Text>
        </Inline>
      ))}
    </Stack>
  );
};

ForgeReconciler.render(<React.StrictMode><Ranking /></React.StrictMode>);
