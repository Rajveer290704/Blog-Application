import React, { useEffect, useState } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar'
import { Textarea } from './ui/textarea'
import { FaHeart, FaRegHeart } from "react-icons/fa6";
// import { FaRegHeart, FaRegComment } from "react-icons/fa";
import { LuSend } from "react-icons/lu";
import { Button } from './ui/button';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { toast } from 'sonner';
import { setBlog } from '@/redux/blogSlice';
import { setComment } from '@/redux/commentSlice';
import { Edit, Trash2 } from 'lucide-react';
import { BsThreeDots } from "react-icons/bs";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"


const CommentBox = ({ selectedBlog }) => {
    const { user } = useSelector(store => store.auth)
    const { comment } = useSelector(store => store.comment)
    const [content, setContent] = useState("")
    // const [replyComment, setReplyComment] = useState(false)
    const { blog } = useSelector(store => store.blog)
    const [activeReplyId, setActiveReplyId] = useState(null);
    const [replyText, setReplyText] = useState('');
    const [editingCommentId, setEditingCommentId] = useState(null);
    const [editedContent, setEditedContent] = useState('');

    const dispatch = useDispatch()

    const handleReplyClick = (commentId) => {
        setActiveReplyId(activeReplyId === commentId ? null : commentId);
        setReplyText('');
    };

    const changeEventHandler = (e) => {
        const inputText = e.target.value;
        if (inputText.trim()) {
            setContent(inputText)
        } else (
            setContent('')
        )
    }

    // console.log(selectedBlog);


    useEffect(() => {
        const getAllCommentsOfBlog = async () => {
            try {
                const res = await axios.get(`http://localhost:8000/api/v1/comment/${selectedBlog._id}/comment/all`)
                const data = res.data.comments
                dispatch(setComment(data))
            } catch (error) {
                console.log(error);

            }
        }
        getAllCommentsOfBlog()
    }, [])

    const commentHandler = async () => {
        try {
            const res = await axios.post(`http://localhost:8000/api/v1/comment/${selectedBlog._id}/create`, { content }, {
                headers: {
                    "Content-Type": "application/json"
                },
                withCredentials: true
            });
            if (res.data.success) {
                let updatedCommentData
                console.log(comment);

                if (comment.length >= 1) {
                    updatedCommentData = [...comment, res.data.comment]
                } else {
                    updatedCommentData = [res.data.comment]
                }
                dispatch(setComment(updatedCommentData))

                const updatedBlogData = blog.map(p =>
                    p._id === selectedBlog._id ? { ...p, comments: updatedCommentData } : p
                );
                dispatch(setBlog(updatedBlogData))
                toast.success(res.data.message)
                setContent("")
            }
        } catch (error) {
            console.log(error);
            toast.error("Failed to add comment")
        }
    }

    const replyHandler = async (parentCommentId) => {
        try {
            const res = await axios.post(`http://localhost:8000/api/v1/comment/${selectedBlog._id}/create`, 
                { content: replyText, parentCommentId }, 
                {
                    headers: {
                        "Content-Type": "application/json"
                    },
                    withCredentials: true
                }
            );
            if (res.data.success) {
                // Update the parent comment's replies array
                const updatedCommentData = comment.map(item => {
                    if (item._id === parentCommentId) {
                        return {
                            ...item,
                            replies: [...(item.replies || []), res.data.comment]
                        };
                    }
                    return item;
                });
                dispatch(setComment(updatedCommentData));
                toast.success(res.data.message);
                setReplyText("");
                setActiveReplyId(null);
            }
        } catch (error) {
            console.log(error);
            toast.error("Failed to add reply");
        }
    }

    const deleteComment = async (commentId) => {
        try {
            const res = await axios.delete(`http://localhost:8000/api/v1/comment/${commentId}/delete`, {
                withCredentials: true
            })
            if (res.data.success) {
                const updatedCommentData = comment.filter((item) => item._id !== commentId)
                console.log(updatedCommentData);

                dispatch(setComment(updatedCommentData))
                toast.success(res.data.message)
            }
        } catch (error) {
            console.log(error);
            toast.error("comment delete nhi hua bhai")

        }
    }

    const editCommentHandler = async (commentId) => {
        try {
            const res = await axios.put(
                `http://localhost:8000/api/v1/comment/${commentId}/edit`,
                { content: editedContent },
                {
                    withCredentials: true,
                    headers: {
                        "Content-Type": "application/json"
                    }
                }
            );

            if (res.data.success) {
                const updatedCommentData = comment.map(item =>
                    item._id === commentId ? { ...item, content: editedContent } : item
                );
                dispatch(setComment(updatedCommentData));
                toast.success(res.data.message);
                setEditingCommentId(null);
                setEditedContent('');
            }
        } catch (error) {
            console.log(error);
            toast.error("Failed to edit comment");
        }
    };

     const likeCommentHandler = async (commentId) => {
         try {
             if (!commentId) {
                 toast.error("Invalid comment ID");
                 return;
             }

             const res = await axios.get(
                 `http://localhost:8000/api/v1/comment/${commentId}/like`,
                 {
                     withCredentials: true,
                 }
             );

             if (res.data.success) {
                 const updatedComment = res.data.updatedComment;

                 const updatedCommentList = comment.map(item => {
                     // Check if it's a top-level comment
                     if (item._id === commentId) {
                         return updatedComment;
                     }
                     // Check if it's a reply within this comment
                     if (item.replies && item.replies.length > 0) {
                         const updatedReplies = item.replies.map(reply => 
                             reply._id === commentId ? updatedComment : reply
                         );
                         return { ...item, replies: updatedReplies };
                     }
                     return item;
                 });

                 dispatch(setComment(updatedCommentList));
                 toast.success(res.data.message)
             }
         } catch (error) {
             console.error("Error liking comment", error);
             toast.error(error.response?.data?.message || "Failed to like comment");
         }
     };


    return (
        <div>
            <div className='flex gap-4 mb-4 items-center'>
                <Avatar>
                    <AvatarImage src={user.photoUrl} />
                    <AvatarFallback>CN</AvatarFallback>
                </Avatar>
                <h3 className='font-semibold'>{user.firstName} {user.lastName}</h3>
            </div>
            <div className='flex gap-3'>
                <Textarea
                    placeholder="Leave a comment"
                    className="bg-gray-100 dark:bg-gray-800"
                    onChange={changeEventHandler}
                    value={content}
                />
                <Button onClick={commentHandler}><LuSend /></Button>
            </div>
            {
                comment.length > 0 ? <div className='mt-7 bg-gray-100 dark:bg-gray-800 p-5 rounded-md'>
                    {
                        comment.map((item, index) => {
                            return <div key={index} className='mb-4'>
                                <div className='flex items-center justify-between'>
                                    <div className='flex gap-3 items-start'>
                                        <Avatar>
                                            <AvatarImage src={item?.userId?.photoUrl} />
                                            <AvatarFallback>CN</AvatarFallback>
                                        </Avatar>
                                        <div className='mb-2 space-y-1 md:w-[400px]'>
                                            <h1 className='font-semibold'>{item?.userId?.firstName} {item?.userId?.lastName} <span className='text-sm ml-2 font-light'>yesterday</span></h1>
                                            {editingCommentId === item?._id ? (
                                                <>
                                                    <Textarea
                                                        value={editedContent}
                                                        onChange={(e) => setEditedContent(e.target.value)}
                                                        className="mb-2 bg-gray-200 dark:bg-gray-700"
                                                    />
                                                    <div className="flex py-1 gap-2">
                                                        <Button size="sm" onClick={() => editCommentHandler(item._id)}>Save</Button>
                                                        <Button size="sm" variant="outline" onClick={() => setEditingCommentId(null)}>Cancel</Button>
                                                    </div>
                                                </>
                                            ) : (
                                                <p className=''>{item?.content}</p>
                                            )}
                                            {/* <p className=''>{item.content}</p> */}
                                            <div className='flex gap-5 items-center'>
                                                <div className='flex gap-2 items-center'>
                                                    <div
                                                        className='flex gap-1 items-center cursor-pointer'
                                                        onClick={() => likeCommentHandler(item._id)}
                                                    >
                                                        {
                                                            item.likes.includes(user._id)
                                                                ? <FaHeart fill='red' />
                                                                : <FaRegHeart />
                                                        }
                                                        <span>{item.numberOfLikes}</span>
                                                    </div>

                                                </div>
                                                {/* <div className='flex gap-2 items-center'>
                                                <FaRegComment /> <span>5</span>
                                            </div> */}
                                                <p onClick={() => handleReplyClick(item._id)} className='text-sm cursor-pointer'>Reply</p>


                                            </div>

                                        </div>
                                    </div>
                                    {/* <Button><Trash2/></Button> */}
                                    {
                                        user._id === item?.userId?._id ? <DropdownMenu>
                                            <DropdownMenuTrigger><BsThreeDots /></DropdownMenuTrigger>
                                            <DropdownMenuContent className="w-[180px]">
                                                <DropdownMenuItem onClick={() => {
                                                    setEditingCommentId(item._id);
                                                    setEditedContent(item.content);
                                                }}><Edit />Edit</DropdownMenuItem>
                                                <DropdownMenuItem className="text-red-500" onClick={() => deleteComment(item._id)}><Trash2 />Delete</DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu> : null
                                    }

                                </div>
                                {/* Display replies */}
                                {item.replies && item.replies.length > 0 && (
                                    <div className='ml-12 mt-3 space-y-3'>
                                        {item.replies.map((reply, replyIndex) => (
                                            <div key={replyIndex} className='flex gap-3 items-start bg-gray-50 dark:bg-gray-700 p-3 rounded-md'>
                                                <Avatar className="w-8 h-8">
                                                    <AvatarImage src={reply?.userId?.photoUrl} />
                                                    <AvatarFallback>CN</AvatarFallback>
                                                </Avatar>
                                                <div className='flex-1'>
                                                    <h3 className='font-semibold text-sm'>{reply?.userId?.firstName} {reply?.userId?.lastName}</h3>
                                                    <p className='text-sm mt-1'>{reply?.content}</p>
                                                    <div className='flex gap-3 items-center mt-2'>
                                                        <div 
                                                            className='flex gap-1 items-center cursor-pointer text-sm'
                                                            onClick={() => reply._id && likeCommentHandler(reply._id)}
                                                        >
                                                            {reply.likes?.includes(user._id) ? <FaHeart fill='red' size={14} /> : <FaRegHeart size={14} />}
                                                            <span>{reply.numberOfLikes || 0}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                
                                {/* Reply input */}
                                {
                                    activeReplyId === item?._id &&
                                    <div className='flex gap-3 w-full px-10 mt-3'>
                                        <Textarea
                                            placeholder="Reply here ..."
                                            className="border-2 dark:border-gray-500 bg-gray-200 dark:bg-gray-700"
                                            onChange={(e) => setReplyText(e.target.value)}
                                            value={replyText}
                                        />
                                        <Button onClick={() => replyHandler(item._id)}><LuSend /></Button>
                                    </div>
                                }
                            </div>
                        })
                    }
                </div> : null
            }

        </div>
    )
}

export default CommentBox
