import { Construction } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';

export default function Placeholder({ title = 'Coming Soon' }) {
    return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4 animate-fade-in">
            <div className="h-20 w-20 rounded-full bg-brand-500/10 flex items-center justify-center border border-brand-500/20 mb-6">
                <Construction className="h-10 w-10 text-brand-500" />
            </div>
            <h1 className="text-3xl font-bold font-outfit text-gray-900 mb-4">
                {title}
            </h1>
            <p className="text-gray-500 max-w-md mb-8">
                We're currently building this page. Check back later to see what we've cooked up!
            </p>
            <Link to="/">
                <Button variant="primary">Return Home</Button>
            </Link>
        </div>
    );
}
