import { usePwa } from '../pwa/lifecycle'
import { useCampus } from '../context/contextManager'
export function NetworkStatus() {
  const online = useCampus((s) => s.sensors.online)
  return (
    <span role="status" className="network-indicator">
      Réseau réel ·{' '}
      {online === null ? 'inconnu' : online ? 'en ligne' : 'hors ligne'}
    </span>
  )
}
export function PwaActions() {
  const { install, standalone, update, cache } = usePwa()
  return (
    <>
      {install && !standalone && (
        <button className="secondary" onClick={install}>
          Installer Smart Campus
        </button>
      )}
      {update && (
        <div className="card detail" role="status">
          <strong>Nouvelle version disponible</strong>
          <p>
            La mise à jour rechargera cette page. Appliquez votre scénario pour
            conserver les modifications.
          </p>
          <button className="primary" onClick={update}>
            Mettre à jour maintenant
          </button>
        </div>
      )}
      {cache === 'failed' && (
        <p role="status">
          La préparation hors ligne a échoué. Rouvrez l’application en ligne
          pour réessayer.
        </p>
      )}
    </>
  )
}
export function OfflineReadiness() {
  const cache = usePwa((s) => s.cache)
  return (
    <p>
      La simulation change les recommandations et les alertes du scénario. Le
      réseau réel et le cache du navigateur restent indépendants.{' '}
      {cache === 'ready'
        ? 'Cette version est prête pour un rechargement hors ligne.'
        : cache === 'preparing'
          ? 'La préparation du cache est en cours.'
          : 'La disponibilité du rechargement hors ligne n’est pas confirmée.'}
    </p>
  )
}
