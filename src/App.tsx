import Header from './components/Header';
import AppRoutes from './routes/AppRoutes';

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-6">
        <AppRoutes />
      </main>
    </div>
  );
}

export default App;
