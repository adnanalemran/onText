import Home from "./Home";

const Welcome = () => {
    return (
        <div className="welcome-page">
            <main className="welcome-main">
                <div className="welcome-copy ">
                    <h1 className="lg:pb-8 pb-4 ">Txt-keep</h1>
                    <Home />
                </div>
            </main>

            <footer className="site-footer">
                <span>
                    <a href="https://github.com/adnanalemran" target="_blank" rel="noopener noreferrer">Adnan Al Emran</a>
                </span>
            </footer>
        </div>
    );
};

export default Welcome;
