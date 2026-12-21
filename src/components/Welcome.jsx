import Home from "./Home";

const Welcome = () => {
    return (
        <div className="welcome-page">
            <main className="welcome-main">
                <div className="welcome-copy">
                    <h1>txt-keep</h1>
                    <p className="welcome-description">
                        Write and share text or code instantly at any URL. Auto-saved in real time.
                    </p>
                    <Home />
                </div>
            </main>

            <footer className="site-footer">
                <span>
                    Built by <a href="https://github.com/adnanalemran" target="_blank" rel="noopener noreferrer">Adnan Al Emran</a>
                    {' · '}Simple text sharing
                </span>
            </footer>
        </div>
    );
};

export default Welcome;
