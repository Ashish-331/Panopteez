import StitchPageShell from "../stitch/StitchPageShell";

export default function HostPageShell({ children, hostName }) {
  return (
    <StitchPageShell active="hosts" subtitle={`Host details · ${hostName}`}>
      {children}
    </StitchPageShell>
  );
}
