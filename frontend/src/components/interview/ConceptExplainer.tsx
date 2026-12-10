import { useState, useEffect } from 'react';
import { aiService } from '../../services/aiService';
import LoadingSpinner from '../common/LoadingSpinner';

interface ConceptExplainerProps {
    concept: string;
    onClose: () => void;
}

const ConceptExplainer = ({ concept, onClose }: ConceptExplainerProps) => {
    const [explanation, setExplanation] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchExplanation = async () => {
            try {
                setLoading(true);
                const response = await aiService.explainConcept(concept);
                setExplanation(response.data.data.explanation);
                setError('');
            } catch (err) {
                console.error('Error explaining concept:', err);
                setError('Failed to generate explanation');
            } finally {
                setLoading(false);
            }
        };

        void fetchExplanation();
    }, [concept]);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl p-8 mx-4 max-h-[80vh] overflow-y-auto animate-slide-up">
                <div className="flex justify-between items-start mb-6">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">Concept Explanation</h2>
                        <p className="text-sm text-gray-500 mt-1">
                            AI-generated explanation of the concept
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {loading ? (
                    <div className="flex justify-center py-8">
                        <LoadingSpinner size="lg" />
                    </div>
                ) : error ? (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-600">
                        {error}
                    </div>
                ) : (
                    <div className="prose prose-blue max-w-none">
                        <div className="mb-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                            <h4 className="text-sm font-medium text-blue-900 mb-1">Concept</h4>
                            <p className="text-gray-700">{concept}</p>
                        </div>
                        <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                            <h4 className="text-sm font-medium text-gray-700 mb-3">Explanation</h4>
                            <div className="text-gray-600 whitespace-pre-wrap leading-relaxed">
                                {explanation}
                            </div>
                        </div>
                    </div>
                )}

                <div className="flex justify-end mt-6">
                    <button
                        onClick={onClose}
                        className="btn btn-outline btn-neutral"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ConceptExplainer;