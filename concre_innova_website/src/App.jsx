import Swal from "sweetalert2";
import { sessionIdentity } from "./services/sessionIdentity";
import { Fragment, useEffect, useState } from "react";
import { BrowserRouter as Router } from "react-router-dom";
import Navbar from "./components/Navbar/Navbar";
import Footer from "./components/Footer/Footer";
import AppRoutes from "./routes/AppRoutes";
import ChatBot from "./pages/Chat/Chat";
import { verifyStoredRecoveryToken } from "./services/authService";
import { getStoredTheme } from "./services/preferencesService";
import { iniciarVigilanciaDeSesion } from "./services/sessionService";

function App() {
  const [identity, setIdentity] = useState(sessionIdentity);
  useEffect(() => {
    const changed = () => setIdentity(sessionIdentity());
    window.addEventListener("authchange", changed);
    window.addEventListener("storage", changed);
    return () => {
      window.removeEventListener("authchange", changed);
      window.removeEventListener("storage", changed);
    };
  }, []);
  useEffect(() => { Swal.close(); }, [identity]);

  useEffect(() => {
    verifyStoredRecoveryToken();
  }, []);

  // La sesion se renueva mientras la persona trabaja, en vez de expulsarla.
  useEffect(() => iniciarVigilanciaDeSesion(), []);

  useEffect(() => {
    const applyTheme = () => {
      document.documentElement.dataset.theme = getStoredTheme();
    };

    applyTheme();

    window.addEventListener("temachange", applyTheme);
    window.addEventListener("storage", applyTheme);

    return () => {
      window.removeEventListener("temachange", applyTheme);
      window.removeEventListener("storage", applyTheme);
    };
  }, []);

  return (
    <Router>
      <Fragment key={identity}>
        <div className="app-shell">
          <Navbar />
          <div className="app-content">
            <AppRoutes />
          </div>
          <Footer />
        </div>
        <ChatBot />
      </Fragment>
    </Router>
  );
}

export default App;
