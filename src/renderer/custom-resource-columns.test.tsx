// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { customResourceColumns } from "./custom-resource-columns";

afterEach(cleanup);

// The printer columns of the CRDs of ESO v2.15.0, `config/crds/bases/` of external-secrets/external-secrets, but
// `AGE`, which the host leaves out of the details itself. The integration tests check the names against the CRDs they
// apply.
const storeColumns = ["Status", "Capabilities", "Ready"];
const crdColumns: Record<string, string[]> = {
  ExternalSecret: ["StoreType", "Store", "Refresh Interval", "Status", "Ready", "Last Sync"],
  ClusterExternalSecret: ["Store", "Refresh Interval", "Ready"],
  PushSecret: ["Status", "Last Sync"],
  SecretStore: storeColumns,
  ClusterSecretStore: storeColumns,
};

// The columns that show as the host shows them, a plain text.
const plainColumns = ["Refresh Interval", "Capabilities"];
// The columns the panel shows as its Store item.
const hiddenColumns = ["StoreType", "Store"];

/** What the extension renders for a column of an object with this status. */
function columnOf(kind: string, name: string, status: unknown) {
  const registration = customResourceColumns.find((candidate) => candidate.kind === kind);
  const column: { Render?: React.ComponentType<any> } | undefined = registration?.columns[name];
  if (!column?.Render) throw new Error(`${kind} does not render ${name}`);
  const { container } = render(<column.Render object={{ kind, metadata: {}, spec: {}, status }} />);

  return { text: container.textContent, className: container.firstElementChild?.getAttribute("class") ?? "" };
}

const ready = (status: string, reason?: string) => ({ conditions: [{ type: "Ready", status, reason }] });

describe("customResourceColumns", () => {
  it("has one registration for each kind", () => {
    expect(customResourceColumns.map(({ kind }) => kind).toSorted()).toEqual(Object.keys(crdColumns).toSorted());
  });

  it.each(customResourceColumns)("names every column of the CRD of $kind but the plain ones", ({ kind, columns }) => {
    expect(Object.keys(columns).toSorted()).toEqual(
      crdColumns[kind].filter((name) => !plainColumns.includes(name)).toSorted(),
    );
  });

  it.each(customResourceColumns)("hides the store of $kind, and renders the rest", ({ columns }) => {
    for (const [name, column] of Object.entries(columns)) {
      expect(column.hidden ?? false, name).toBe(hiddenColumns.includes(name));
    }
  });

  it.each([
    ["ExternalSecret", "SecretSynced", "SecretSyncedError"],
    ["PushSecret", "Synced", "Errored"],
    ["SecretStore", "Valid", "ValidationFailed"],
    ["ClusterSecretStore", "Valid", "ValidationFailed"],
  ])("renders the Status of %s as a badge in the color of the condition", (kind, success, failure) => {
    expect(columnOf(kind, "Status", ready("True", success))).toEqual({ text: success, className: "success" });
    expect(columnOf(kind, "Status", ready("False", failure))).toEqual({ text: failure, className: "error" });
    expect(columnOf(kind, "Status", undefined)).toEqual({ text: "Unknown", className: "" });
  });

  it.each(["ExternalSecret", "ClusterExternalSecret", "SecretStore", "ClusterSecretStore"])(
    "renders the Ready of %s as a badge",
    (kind) => {
      expect(columnOf(kind, "Ready", ready("True")).text).toBe("true");
      expect(columnOf(kind, "Ready", ready("False")).text).toBe("false");
      expect(columnOf(kind, "Ready", undefined).text).toBe("-");
    },
  );

  it.each(["ExternalSecret", "PushSecret"])("renders the Last Sync of %s as the time since it", (kind) => {
    expect(columnOf(kind, "Last Sync", { refreshTime: "2024-01-01T00:00:00Z" }).text).toBe(
      "since 2024-01-01T00:00:00Z",
    );
    expect(columnOf(kind, "Last Sync", undefined).text).toBe("-");
  });
});
