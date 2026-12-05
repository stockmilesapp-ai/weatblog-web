import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";
import { app } from "./firebase";

// Firestore ని ఒక్కసారే, ఇక్కడ మాత్రమే initialize చేయాలి.
// Local cache: ఒకసారి చదివినది మళ్ళీ download కాదు, offline లో కూడా కనిపిస్తుంది.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
  }),
});
