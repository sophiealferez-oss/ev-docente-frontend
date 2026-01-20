import Header from './components/Header';
import AppRoutes from './routes/AppRoutes';
import ScrollButton from './components/ScrollButton';

function App() {
  return (
    <div>
      <Header />
      <main>
        <AppRoutes />
      </main>
      <ScrollButton />
    </div>
  );
}

export default App;
