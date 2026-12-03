import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert({ projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, clientEmail: process.env.FIREBASE_CLIENT_EMAIL, privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g,"\n") }) });
try {
  const u = await getAuth().getUserByEmail("admin@todaysatta.com");
  console.log("auth user: exists, disabled=", u.disabled, "providers=", u.providerData.map(p=>p.providerId));
  const d = await getFirestore().collection("admins").doc(u.uid).get();
  console.log("admins doc:", d.exists ? JSON.stringify({role:d.data().role,isActive:d.data().isActive}) : "MISSING");
} catch (e) { console.log("ERR", e.code || "", e.message.slice(0,200)); }
