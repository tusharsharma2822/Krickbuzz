import { Routes, Route } from "react-router-dom";

import MainLayout from "./layouts/MainLayout.jsx";

import HomePage from "./pages/Homepage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

import PredictionPanel from "./features/predictions/components/PredictionPanel.jsx";
import LeaderboardPanel from "./features/leaderboard/components/LeaderBoardPanel.jsx";
import ChatPanel from "./features/chat/components/ChatPanel.jsx";

const App = () => {
    return (
        <Routes>

            <Route element={<MainLayout />}>

                <Route
                    index
                    element={<HomePage />}
                />

                <Route
                    path="predictions"
                    element={<PredictionPanel />}
                />

                <Route
                    path="leaderboard"
                    element={<LeaderboardPanel />}
                />

                <Route
                    path="fan-zone"
                    element={<ChatPanel />}
                />

                <Route
                    path="login"
                    element={<LoginPage />}
                />

                <Route
                    path="signup"
                    element={<SignupPage />}
                />

            </Route>

            <Route
                path="*"
                element={<NotFoundPage />}
            />

        </Routes>
    );
};

export default App;