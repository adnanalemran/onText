import { useState } from "react";
import { useNavigate } from "react-router-dom";

const getRandomNumber = () => Math.floor(100 + Math.random() * 900);

const Home = () => {
    const [noteName, setNoteName] = useState("");
    const navigate = useNavigate();

    const openNote = (event) => {
        event.preventDefault();
        const name = noteName.trim().replace(/^\/+/, "");
        if (name) {
            navigate(`/${encodeURIComponent(name)}`);
        }
    };

    const openRandomNote = () => navigate(`/${getRandomNumber()}`);

    return (
        <div className="note-entry">
            <form className="note-entry-form" onSubmit={openNote}>
                <label className="note-entry-field">
                    <span aria-hidden="true">/</span>
                    <input
                        autoComplete="off"
                        aria-label="Note name"
                        placeholder="mycode"
                        value={noteName}
                        onChange={(event) => setNoteName(event.target.value)}
                    />
                </label>
                <button className="open-button" type="submit" disabled={!noteName.trim()}>
                    Open <span aria-hidden="true">→</span>
                </button>
            </form>
            <button
                className="random-button"
                type="button"
                onClick={openRandomNote}
                aria-label="Open a random new note"
                title="Create a random note"
            >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                    <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
                </svg>
            </button>
        </div>
    );
};

export default Home;
