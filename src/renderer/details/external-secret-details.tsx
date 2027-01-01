import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import { ExternalSecret } from "../api/externalsecret/externalsecret-v1";
import { selfLinkOf, storeSelfLink } from "../api/links";
import { getGenericTarget, getReadyMessage } from "../api/store-helpers";
import { ExternalSecretDataItems } from "./external-secret-data";

const { observer } = MobxReact;

const {
  Component: { DrawerItem, MaybeLink },
  K8sApi: { ConfigMap, Secret },
  Navigation: { getMaybeDetailsUrl },
} = Renderer;

export type ExternalSecretDetailsProps = Renderer.Component.KubeObjectDetailsProps<ExternalSecret>;

/**
 * The details of an ExternalSecret. The host's own details of a custom resource, next to the panel, show the printer
 * columns of the CRD (Refresh Interval, Status, Ready, Last Sync) and the conditions, so the panel shows only what they
 * leave out: the target Secret, or ConfigMap, as a link, the store as a link in place of its two columns, which
 * `customResourceColumns` hides, the policies, the message of the Ready condition, which the host shows only in a
 * tooltip, and the data mappings.
 */
export const ExternalSecretDetails = observer(({ object }: ExternalSecretDetailsProps) => {
  const message = getReadyMessage(object.status?.conditions);
  const storeName = ExternalSecret.getStoreName(object);
  const storeType = ExternalSecret.getStoreType(object);
  const targetName = ExternalSecret.getTargetName(object);
  const syncedResourceVersion = ExternalSecret.getSyncedResourceVersion(object);
  const target = object.spec.target;
  const genericTarget = getGenericTarget(target);
  // Only a ConfigMap has a model of the host to link to among the other kinds.
  const isConfigMap = genericTarget?.apiVersion === "v1" && genericTarget.kind === "ConfigMap";

  return (
    <>
      {genericTarget ? (
        <DrawerItem name="Target">
          <MaybeLink to={isConfigMap ? getMaybeDetailsUrl(selfLinkOf(ConfigMap, targetName, object.getNs())) : ""}>
            {`${genericTarget.kind}/${targetName}`}
          </MaybeLink>
        </DrawerItem>
      ) : (
        <DrawerItem name="Target Secret">
          <MaybeLink to={getMaybeDetailsUrl(selfLinkOf(Secret, targetName, object.getNs()))}>{targetName}</MaybeLink>
        </DrawerItem>
      )}
      <DrawerItem name="Store">
        <MaybeLink to={getMaybeDetailsUrl(storeSelfLink(storeType, storeName, object.getNs()))}>
          {storeName ? `${storeType}/${storeName}` : "-"}
        </MaybeLink>
      </DrawerItem>
      <DrawerItem name="Creation Policy">{target?.creationPolicy ?? "Owner"}</DrawerItem>
      <DrawerItem name="Deletion Policy">{target?.deletionPolicy ?? "Retain"}</DrawerItem>
      <DrawerItem name="Immutable" hidden={!target?.immutable}>
        true
      </DrawerItem>
      <DrawerItem name="Refresh Policy">{object.spec.refreshPolicy ?? "Periodic"}</DrawerItem>
      <DrawerItem name="Message" hidden={!message}>
        {message}
      </DrawerItem>
      <DrawerItem name="Synced Resource Version" hidden={!syncedResourceVersion}>
        {syncedResourceVersion}
      </DrawerItem>
      <ExternalSecretDataItems spec={object.spec} />
    </>
  );
});
