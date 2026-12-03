// المزامنة بحساب جوجل عن طريق Firebase (Auth + Firestore)
import CONFIG from './firebase-config.js?v=1';

const V = '10.12.2';
const B = `https://www.gstatic.com/firebasejs/${V}/`;

export async function initSync({ onRemote, onStatus }) {
  if (!CONFIG || !CONFIG.apiKey) { onStatus('nocfg'); return null; }
  const [{ initializeApp }, A, F] = await Promise.all([
    import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'), import(B + 'firebase-firestore.js')
  ]);
  const app = initializeApp(CONFIG);
  const auth = A.getAuth(app);
  try { await A.setPersistence(auth, A.indexedDBLocalPersistence); } catch (e) {}
  let db;
  try { db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
  catch (e) { db = F.getFirestore(app); }
  let unsub = null, ref = null;
  A.getRedirectResult(auth).catch(() => {});
  A.onAuthStateChanged(auth, u => {
    if (unsub) { unsub(); unsub = null; }
    ref = null;
    if (!u) { onStatus('signedout'); return; }
    ref = F.doc(db, 'users', u.uid);
    onStatus('syncing');
    unsub = F.onSnapshot(ref, snap => {
      if (snap.metadata.hasPendingWrites) return;
      onRemote(snap.exists() ? snap.data() : null);
    }, () => onStatus('err'));
  });
  return {
    user: () => auth.currentUser,
    async signIn() {
      const pr = new A.GoogleAuthProvider();
      pr.setCustomParameters({ prompt: 'select_account' });
      try { await A.signInWithPopup(auth, pr); }
      catch (e) {
        if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) await A.signInWithRedirect(auth, pr);
        else if (e.code !== 'auth/popup-closed-by-user') throw e;
      }
    },
    signOut: () => A.signOut(auth),
    async push(data) { if (!ref) return; await F.setDoc(ref, data, { merge: true }); onStatus('ok'); },
    async refresh() { if (!ref) return; try { const s = await F.getDocFromServer(ref); onRemote(s.exists() ? s.data() : null); } catch (e) {} }
  };
}
