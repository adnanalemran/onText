
import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Welcome from './components/Welcome';

const Note = lazy(() => import('./components/Note'));

const App = () => {
    return (
        <Router>
            <Routes>
                <Route
                    path="/:title"
                    element={
                        <Suspense fallback={<div className="route-loading" role="status">Loading editor...</div>}>
                            <Note />
                        </Suspense>
                    }
                />
                <Route path="/" element={<Welcome />} />
                {/* Add more routes if needed */}
            </Routes>
        </Router>
    );
};

export default App;
