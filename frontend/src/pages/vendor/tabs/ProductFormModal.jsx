import React, { useState, useEffect } from 'react';
import { FiX, FiUploadCloud } from 'react-icons/fi';
import { useFetch } from '../../../hooks/index.js';
import { categoryApi } from '../../../api/index.js';
import { resolveImageUrl, getAttributeTemplateForCategory, parseAttributeString, serializeAttributes } from '../../../utils/index.js';

const Field = ({ name, label, value, onChange, type = 'text', placeholder, required = true, disabled = false }) => (
    <div className="form-control">
        <label htmlFor={name} className="label"><span className="label-text">{label} {required && '*'}</span></label>
        <input type={type} id={name} name={name} value={value} onChange={onChange} placeholder={placeholder} required={required} disabled={disabled} className="input input-bordered w-full" />
    </div>
);

const Textarea = ({ name, label, value, onChange, placeholder, required = true, rows = 3, hint = '' }) => (
    <div className="form-control">
        <label htmlFor={name} className="label"><span className="label-text">{label} {required && '*'}</span></label>
        <textarea id={name} name={name} value={value} onChange={onChange} placeholder={placeholder} required={required} rows={rows} className="textarea textarea-bordered w-full"></textarea>
        {hint ? <p className="mt-1 text-xs text-text-secondary">{hint}</p> : null}
    </div>
);

const Select = ({ name, label, value, onChange, children, required = true }) => (
    <div className="form-control">
        <label htmlFor={name} className="label"><span className="label-text">{label} {required && '*'}</span></label>
        <select id={name} name={name} value={value} onChange={onChange} required={required} className="select select-bordered w-full">
            {children}
        </select>
    </div>
);

const ProductFormModal = ({ product, onClose, onSave, loading }) => {
    const isEditing = Boolean(product?._id);
    const [submitMode, setSubmitMode] = useState('review');
    const productAttributes = product?.attributes && typeof product.attributes === 'object'
        ? Object.entries(product.attributes).map(([k, v]) => `${k}:${v}`).join(', ')
        : '';

    const [form, setForm] = useState({
        name: '',
        description: '',
        price: '',
        comparePrice: '',
        countInStock: '',
        category: '',
        subCategory: '',
        brand: '',
        tags: '',
        ...product,
        coreFeatures: Array.isArray(product?.coreFeatures) ? product.coreFeatures.join('\n') : '',
        availableColors: Array.isArray(product?.availableColors) ? product.availableColors.join(', ') : '',
        attributes: productAttributes,
        images: product?.images || [],
    });
    const [imageFiles, setImageFiles] = useState([]);

    const { data: categoriesData } = useFetch(categoryApi.getAll);
    const categories = categoriesData?.categories || [];
    const rootCategories = categoriesData?.roots || categories.filter((category) => !category.parent);
    const currentSubCategories = categories.filter((category) => String(category.parent) === String(form.category));
    const selectedRoot = rootCategories.find((category) => String(category._id) === String(form.category));
    const selectedSubCategory = currentSubCategories.find((category) => String(category._id) === String(form.subCategory));
    const attributeTemplate = getAttributeTemplateForCategory(selectedRoot?.name, selectedSubCategory?.name);
    const parsedAttributes = parseAttributeString(form.attributes || '');

    const setTemplateAttribute = (key, value) => {
        const next = { ...parsedAttributes };
        if (!value) {
            delete next[key];
        } else {
            next[key] = value;
        }
        setForm((prev) => ({ ...prev, attributes: serializeAttributes(next) }));
    };

    useEffect(() => {
        if (!product && !form.category && rootCategories.length > 0) {
            setForm((prev) => ({ ...prev, category: rootCategories[0]._id }));
        }
    }, [product, form.category, rootCategories]);

    useEffect(() => {
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, []);

    const handleSet = (e) => {
        const { name, value, type, checked } = e.target;
        setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    const handleImageChange = (e) => {
        if (e.target.files) {
            setImageFiles(Array.from(e.target.files));
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const formData = new FormData();
        
        // Append all form fields to formData
        Object.keys(form).forEach(key => {
            if (key !== 'images') {
                formData.append(key, form[key]);
            }
        });
        formData.append('listingStatus', submitMode === 'draft' ? 'Draft' : 'Pending Review');

        // Append existing image URLs
        form.images.forEach(image => {
            formData.append('existingImages[]', image);
        });

        // Append new image files
        imageFiles.forEach(file => {
            formData.append('images', file);
        });

        onSave(formData, product?._id);
    };

    return (
        <div className="fixed inset-0 z-[120] bg-slate-900/45 backdrop-blur-[1px] px-1.5 sm:px-6 py-1.5 sm:py-4">
            <div className="mx-auto h-full max-w-[1400px] rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col overflow-hidden">
                <div className="flex items-start sm:items-center justify-between gap-3 border-b border-slate-200 px-3 sm:px-6 py-3">
                    <div>
                        <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                            {isEditing ? 'Edit Product Listing' : 'Create Product Listing'}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">This editor is workspace-sized for faster input without cramped scrolling.</p>
                    </div>
                    <button onClick={onClose} className="btn btn-ghost btn-sm shrink-0" type="button"><FiX /> Close</button>
                </div>

                <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
                    <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-3 sm:py-4">
                        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                            <section className="xl:col-span-8 space-y-4">
                                <div className="rounded-lg border border-neutral-border bg-neutral-bg p-3 text-xs text-text-secondary">
                                    Professional listings convert better. Include model details, key benefits, warranty terms, and exact variants.
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <Field name="name" label="Product Name" value={form.name} onChange={handleSet} />
                                    <Field name="brand" label="Brand" value={form.brand} onChange={handleSet} />
                                </div>

                                <Textarea
                                    name="description"
                                    label="Professional Description"
                                    value={form.description}
                                    onChange={handleSet}
                                    rows={5}
                                    placeholder="Highlight top value in 1-2 lines, then include quality, performance, and ideal use case."
                                    hint="Tip: Lead with outcome (what customer gets), then specs, then warranty/assurance."
                                />

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <Textarea
                                        name="coreFeatures"
                                        label="Core Features (one per line)"
                                        value={form.coreFeatures || ''}
                                        onChange={handleSet}
                                        placeholder={"6.7-inch AMOLED Display\nSnapdragon Processor\n5000mAh Battery"}
                                        required={false}
                                        rows={4}
                                    />
                                    <Textarea
                                        name="availableColors"
                                        label="Available Colors (comma-separated)"
                                        value={form.availableColors || ''}
                                        onChange={handleSet}
                                        placeholder="Midnight Black, Ocean Blue, Sunset Gold"
                                        required={false}
                                        rows={4}
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <Field name="price" label="Price (NPR)" type="number" value={form.price} onChange={handleSet} />
                                    <Field name="comparePrice" label="Compare Price (Optional)" type="number" value={form.comparePrice} onChange={handleSet} required={false} />
                                    <Field name="countInStock" label="Stock Quantity" type="number" value={form.countInStock} onChange={handleSet} />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <Select
                                        name="category"
                                        label="Department"
                                        value={form.category}
                                        onChange={(e) => {
                                            handleSet(e);
                                            setForm((prev) => ({ ...prev, subCategory: '' }));
                                        }}
                                    >
                                        <option value="">Select Department</option>
                                        {rootCategories.map(cat => <option key={cat._id} value={cat._id}>{cat.name}</option>)}
                                    </Select>
                                    <Select name="subCategory" label="Sub Category" value={form.subCategory || ''} onChange={handleSet} required={false}>
                                        <option value="">Select Sub Category (Optional)</option>
                                        {currentSubCategories.map(cat => <option key={cat._id} value={cat._id}>{cat.name}</option>)}
                                    </Select>
                                    <Field name="tags" label="Tags (comma-separated)" value={form.tags} onChange={handleSet} required={false} />
                                </div>

                                <Field
                                    name="attributes"
                                    label="Attributes (key:value, comma-separated)"
                                    value={form.attributes || ''}
                                    onChange={handleSet}
                                    placeholder="material:polyester, fit:regular, warranty:1 year"
                                    required={false}
                                />

                                {attributeTemplate.length > 0 && (
                                    <div className="rounded-lg border border-neutral-border bg-neutral-bg p-3 sm:p-4">
                                        <p className="text-sm font-semibold text-text-primary mb-3">
                                            Suggested Attributes for {selectedSubCategory?.name || selectedRoot?.name}
                                        </p>
                                        <div className="grid sm:grid-cols-2 gap-3">
                                            {attributeTemplate.map((field) => (
                                                <div key={field.key}>
                                                    <label className="label"><span className="label-text">{field.label}</span></label>
                                                    {field.type === 'select' ? (
                                                        <select
                                                            value={parsedAttributes[field.key] || ''}
                                                            onChange={(e) => setTemplateAttribute(field.key, e.target.value)}
                                                            className="select select-bordered w-full"
                                                        >
                                                            <option value="">Select {field.label}</option>
                                                            {field.options.map((option) => (
                                                                <option key={option} value={option}>{option}</option>
                                                            ))}
                                                        </select>
                                                    ) : (
                                                        <input
                                                            value={parsedAttributes[field.key] || ''}
                                                            onChange={(e) => setTemplateAttribute(field.key, e.target.value)}
                                                            className="input input-bordered w-full"
                                                            placeholder={`Enter ${field.label.toLowerCase()}`}
                                                        />
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </section>

                            <aside className="xl:col-span-4 space-y-4 xl:sticky xl:top-0 self-start">
                                <div>
                                    <label className="label"><span className="label-text">Product Images</span></label>
                                    <div className="relative p-4 border-2 border-dashed border-neutral-border rounded-lg text-center bg-slate-50">
                                        <FiUploadCloud className="mx-auto h-12 w-12 text-text-secondary" />
                                        <p className="mt-2 text-sm text-text-secondary">Click to upload product images</p>
                                        <input type="file" multiple onChange={handleImageChange} className="opacity-0 absolute inset-0 w-full h-full cursor-pointer" />
                                    </div>
                                    <div className="mt-4 grid grid-cols-3 gap-3">
                                        {form.images.map((img, i) => (
                                            <div key={i} className="relative aspect-square">
                                                <img src={resolveImageUrl(img)} alt="product" className="w-full h-full object-cover rounded-lg" />
                                            </div>
                                        ))}
                                        {imageFiles.map((file, i) => (
                                            <div key={`${file.name}-${i}`} className="relative aspect-square">
                                                <img src={URL.createObjectURL(file)} alt="preview" className="w-full h-full object-cover rounded-lg" />
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 space-y-2">
                                    <p className="font-semibold text-slate-700">Listing Quality Notes</p>
                                    <p>For electronics, include processor, display, battery, network and warranty.</p>
                                    <p>Draft keeps listing private until you submit for review.</p>
                                </div>
                            </aside>
                        </div>
                    </div>

                    <div className="border-t border-slate-200 px-3 sm:px-6 py-3 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3 bg-white">
                        <button type="button" onClick={onClose} className="btn btn-ghost w-full sm:w-auto">Cancel</button>
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                            <button
                                type="submit"
                                className="btn btn-secondary w-full sm:w-auto"
                                disabled={loading}
                                onClick={() => setSubmitMode('draft')}
                            >
                                {loading && submitMode === 'draft' ? 'Saving Draft...' : 'Save as Draft'}
                            </button>
                            <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={loading} onClick={() => setSubmitMode('review')}>
                                {loading && submitMode === 'review' ? 'Submitting...' : isEditing ? 'Update & Submit for Review' : 'Create & Submit for Review'}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ProductFormModal;
