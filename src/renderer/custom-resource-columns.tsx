import { type Common, Renderer } from "@freelensapp/extensions";
import { ClusterExternalSecret } from "./api/clusterexternalsecret/clusterexternalsecret-v1";
import { ClusterSecretStore } from "./api/clustersecretstore/clustersecretstore-v1";
import { ExternalSecret } from "./api/externalsecret/externalsecret-v1";
import { PushSecret } from "./api/pushsecret/pushsecret-v1alpha1";
import { SecretStore } from "./api/secretstore/secretstore-v1";
import { getReady, getStatusClass, getStoreStatusText } from "./api/store-helpers";
import { LastSync } from "./pages/last-sync";

const {
  Component: { Badge, BadgeBoolean },
} = Renderer;

type ColumnProps<K extends Renderer.K8sApi.KubeObject> = Common.Types.CustomResourceColumnProps<K>;

const hidden = { hidden: true } as const;

const storeColumns = {
  Status: {
    Render: ({ object }: ColumnProps<SecretStore | ClusterSecretStore>) => (
      <Badge
        label={getStoreStatusText(object.status?.conditions)}
        className={getStatusClass(object.status?.conditions)}
      />
    ),
  },
  Ready: {
    Render: ({ object }: ColumnProps<SecretStore | ClusterSecretStore>) => (
      <BadgeBoolean value={getReady(object.status?.conditions)} />
    ),
  },
};

/**
 * How the host shows the printer columns of the CRDs in the details, and in
 * its own list of a kind: the store is hidden, because the panel of the
 * extension shows it as one link, and the status, the Ready condition and the
 * last sync look as on the list pages of the extension. The host ignores a name
 * the CRD does not have, without a log, so the tests compare the names with the
 * CRDs.
 */
export const customResourceColumns = [
  Renderer.K8sApi.columnsFor(ExternalSecret, {
    columns: {
      StoreType: hidden,
      Store: hidden,
      Status: {
        Render: ({ object }) => (
          <Badge label={ExternalSecret.getStatusText(object)} className={ExternalSecret.getStatusClass(object)} />
        ),
      },
      Ready: { Render: ({ object }) => <BadgeBoolean value={ExternalSecret.getReady(object)} /> },
      "Last Sync": { Render: ({ object }) => <LastSync timestamp={ExternalSecret.getRefreshTime(object)} /> },
    },
  }),
  Renderer.K8sApi.columnsFor(ClusterExternalSecret, {
    columns: {
      Store: hidden,
      Ready: { Render: ({ object }) => <BadgeBoolean value={ClusterExternalSecret.getReady(object)} /> },
    },
  }),
  Renderer.K8sApi.columnsFor(PushSecret, {
    columns: {
      Status: {
        Render: ({ object }) => (
          <Badge label={PushSecret.getStatusText(object)} className={PushSecret.getStatusClass(object)} />
        ),
      },
      // ESO 0.15 does not have the column yet, nor that of the ExternalSecret.
      "Last Sync": { Render: ({ object }) => <LastSync timestamp={PushSecret.getRefreshTime(object)} /> },
    },
  }),
  Renderer.K8sApi.columnsFor(SecretStore, { columns: storeColumns }),
  Renderer.K8sApi.columnsFor(ClusterSecretStore, { columns: storeColumns }),
];
