import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-900">
              <div className="text-center space-y-2">
                <h1 className="text-2xl font-semibold">WAP Client Ready</h1>
                <p className="text-sm text-slate-500">Clean v2 rebuild workspace</p>
              </div>
            </div>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
